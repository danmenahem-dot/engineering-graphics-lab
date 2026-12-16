// מודל תלת־ממדי ב־Three.js (מקומי). הציור סינכרוני: update(state) ואז render — כך הסרטון דטרמיניסטי.
import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import * as G from './geometry.mjs?v=0cfa527637';

const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const rad = d => d * Math.PI / 180;

export function createScene(host, solid, options = {}) {
  const { W, D, H } = solid;
  const slopeEnd = solid.edges.find(e => e.id === 's1')?.b;
  const colors = { ink: css('--ink'), dim: css('--dim'), hid: css('--hidden'), x: css('--cx'), y: css('--cy'), z: css('--cz'), hl: css('--hl'), k: css('--k'), base: css('--part-base'), slope: css('--part-slope'), rib: css('--part-rib'), notch: css('--part-notch') };
  const tones = { wall: 'base', slot: 'notch', ramp: 'slope', cap: 'rib', pocket: 'notch' };
  const partColor = part => colors[tones[part] ?? part] ?? colors.ink;
  const [cx, cy, cz] = options.center ?? [W / 2, D / 2, H / 2];
  const toW = ([u, d, h]) => new THREE.Vector3(u - cx, h - cz, cy - d);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  host.append(renderer.domElement);
  const labels = document.createElement('div'); labels.className = 'labels3d'; host.append(labels);
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);
  const lineMats = [];
  function fat(points, color, width, { dashed = false, depth = true, order = 2 } = {}) {
    const geo = new LineGeometry(); geo.setPositions(points.flatMap(p => [p.x, p.y, p.z]));
    const mat = new LineMaterial({ color: new THREE.Color(color), linewidth: width, dashed, dashSize: 3.2, gapSize: 2.6, transparent: true, depthTest: depth, depthWrite: false });
    const l = new Line2(geo, mat); l.computeLineDistances(); l.renderOrder = order; lineMats.push(mat); return l;
  }
  const setPts = (l, a, b) => { l.geometry.setPositions([a.x, a.y, a.z, b.x, b.y, b.z]); l.computeLineDistances(); };
  // פאות
  const light = [-0.35, -0.55, 0.76];
  function faceMesh(points, face, shade) {
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 });
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 0; scene.add(m);
    return { m, face, shade };
  }
  const batches = new Map();
  let faces = solid.faces.flatMap((face, index) => {
    const ax = face.n.map(Math.abs), k = ax.indexOf(Math.max(...ax)), [i, j] = [0, 1, 2].filter(q => q !== k);
    const tris = THREE.ShapeUtils.triangulateShape(face.v.map(p => new THREE.Vector2(p[i], p[j])), []);
    const points = tris.flat().map(n => toW(face.v[n])), shade = 0.55 + 0.45 * Math.abs(G.dot(face.n, light));
    if (!options.mergeFaces) return [{ ...faceMesh(points, face, shade), index }];
    const group = Math.round(shade * 14) / 14;
    if (!batches.has(group)) batches.set(group, []);
    batches.get(group).push(...points);
    return [];
  });
  if (options.mergeFaces) faces = [...batches].map(([shade, points]) => faceMesh(points, { part: 'base' }, shade));
  const edges = new Map(solid.edges.map(e => {
    const pts = [toW(e.a), toW(e.b)];
    const hid = fat(pts, colors.hid, 1.4, { dashed: true, depth: false, order: 1 }), vis = fat(pts, colors.ink, 2.2), glow = fat(pts, colors.hl, 5, { depth: false, order: 3 });
    scene.add(hid, vis, glow); return [e.id, { e, hid, vis, glow }];
  }));
  const mark = fat([toW([0, 0, 0]), toW([1, 0, 0])], colors.x, 6, { depth: false, order: 4 }); scene.add(mark);
  const proj = Array.from({ length: 4 }, (_, i) => { const l = fat([toW([0, 0, 0]), toW([1, 0, 0])], i < 2 ? colors.y : colors.z, 1.6, { dashed: true, depth: false, order: 3 }); scene.add(l); return l; });
  // לוחות ההיטל והמבטים עליהם
  const off = 18, planes = new THREE.Group();
  const quad = pts => { const g = new THREE.BufferGeometry().setFromPoints([0, 1, 2, 0, 2, 3].map(n => toW(pts[n]))); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x6f8fc0, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false })); m.renderOrder = -1; planes.add(m); planes.add(fat([...pts, pts[0]].map(toW), colors.dim, 1, { order: 0 })); };
  if (!options.foldedSheet) {
    quad([[-off, D + off, -off], [W + off, D + off, -off], [W + off, D + off, H + off], [-off, D + off, H + off]]);
    quad([[-off, -off, -off], [W + off, -off, -off], [W + off, D + off, -off], [-off, D + off, -off]]);
  }
  for (const e of options.foldedSheet ? [] : solid.edges) {
    for (const r of G.runs(solid, e, G.VIEW_EYE.front, 24)) if (r.vis) planes.add(fat([r.a, r.b].map(([u, , h]) => toW([u, D + off, h])), colors.dim, 1.3, { order: 0 }));
    for (const r of G.runs(solid, e, G.VIEW_EYE.top, 24)) if (r.vis) planes.add(fat([r.a, r.b].map(([u, d]) => toW([u, d, -off])), colors.dim, 1.3, { order: 0 }));
  }
  scene.add(planes);
  // צירים לשתי המערכות
  const axisGroups = Object.fromEntries(['left', 'right'].map(side => {
    const s = G.axisSystem(solid, side), g = new THREE.Group(), tips = [];
    for (const [key, dir, len] of [['x', s.x, W], ['y', s.y, D], ['z', s.z, H]]) {
      const sign = key === 'z' ? 1 : -1, tip = G.add(s.origin, G.mul(dir, sign * (len + 16)));
      g.add(fat([toW(s.origin), toW(tip)], colors[key], 2, { depth: false, order: 2 })); tips.push({ text: (sign > 0 ? '+' : '−') + key, p: toW(tip), color: colors[key] });
      if (key !== 'z') { const pos = G.add(s.origin, G.mul(dir, 24)); g.add(fat([toW(s.origin), toW(pos)], colors[key], 2, { dashed: true, depth: false })); tips.push({ text: '+' + key, p: toW(pos), color: colors[key] }); }
    }
    scene.add(g); return [side, { g, tips, origin: toW(s.origin) }];
  }));
  const kArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 50, colors.k, 13, 8); scene.add(kArrow);
  const section = new THREE.Group();
  const sectionOutline = options.sections ? fat([toW([0, 0, 0]), toW([1, 0, 0])], colors.k, 1.4, { depth: false }) : null;
  const slicePlane = new THREE.Plane();
  let lastSection = null;
  if (sectionOutline) { renderer.localClippingEnabled = true; scene.add(section, sectionOutline); }

  let size = [1, 1], pose = { az: -35, el: 28, zoom: 1 }, last = null;
  function resize() {
    const w = Math.max(2, host.clientWidth), h = Math.max(2, host.clientHeight);
    if (w === size[0] && h === size[1]) return;
    size = [w, h];
    renderer.setSize(w, h, false); for (const m of lineMats) m.resolution.set(w, h);
  }
  const dirOf = (az, el) => new THREE.Vector3(Math.sin(rad(az)) * Math.cos(rad(el)), Math.sin(rad(el)), Math.cos(rad(az)) * Math.cos(rad(el)));
  const screen = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * size[0], (1 - p.y) / 2 * size[1]]; };

  // state: {pose, side, layers, highlight, done:Set|null(=הכל), now:[], q, mark:{a,b,axis,q}|null, k:boolean}
  function update(state) {
    last = state; pose = state.pose || pose; resize();
    const lay = state.layers, eye = dirOf(pose.az, Math.max(-89.9, Math.min(89.9, pose.el)));
    camera.position.copy(eye.clone().multiplyScalar(500)); camera.up.set(0, 1, 0); camera.lookAt(0, 0, 0);
    const span = (options.span ?? (lay.planes ? 175 : 142)) / (pose.zoom || 1), asp = size[0] / size[1];
    const hh = asp >= 1 ? span / 2 : span / 2 / asp, hw = hh * asp;
    camera.left = -hw; camera.right = hw; camera.top = hh; camera.bottom = -hh; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const sectionState = state.section;
    if (sectionOutline) {
      section.visible = !!sectionState;
      sectionOutline.visible = !!sectionState;
      if (sectionState && sectionState !== lastSection) {
        for (const outline of section.children.slice()) {
          section.remove(outline);
          lineMats.splice(lineMats.indexOf(outline.material), 1);
          outline.material.dispose(); outline.geometry.dispose();
        }
        const { cut, rings, keep = 1 } = sectionState, { u, v, n, origin } = cut;
        const normal = new THREE.Vector3(n[0], n[2], -n[1]).multiplyScalar(keep);
        slicePlane.setFromNormalAndCoplanarPoint(normal, toW(origin));
        const extent = Math.max(solid.W, solid.D, solid.H) * .64;
        const corners = [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]]
          .map(([a,b]) => toW(G.add(origin, G.add(G.mul(u,a*extent),G.mul(v,b*extent)))));
        sectionOutline.geometry.setPositions(corners.flatMap(p => [p.x,p.y,p.z]));
        sectionOutline.computeLineDistances();
        for (const ring of rings) {
          const l = fat([...ring, ring[0]].map(toW), colors.hl, 3.6, { depth: false, order: 3 });
          l.material.resolution.set(...size); section.add(l);
        }
      }
      lastSection = sectionState;
    }
    const clipped = sectionState?.clipped ? [slicePlane] : [];
    for (const f of faces) {
      f.m.visible = lay.faces && lay.alpha > 0.01;
      const focus = state.focusParts?.includes(f.face.part);
      f.m.material.color.set(lay.parts ? partColor(f.face.part) : colors.base).multiplyScalar(f.shade);
      if (state.faceIndex !== undefined && state.faceIndex === f.index) f.m.material.color.set(colors.hl);
      f.m.material.opacity = lay.alpha * (state.focusParts ? focus ? .78 : .09 : state.detail ? .28 : 1);
      f.m.material.depthWrite = !state.focusParts || focus;
      f.m.material.clippingPlanes = clipped;
    }
    for (const [id, o] of edges) {
      const done = !state.done || state.done.has(id), now = state.now?.includes(id), hl = state.highlight === id;
      const focus = state.focusEdges?.includes(id);
      const strength = state.detail
        ? focus ? 1 : done || lay.future ? 0.18 : 0
        : done ? 1 : now ? 0.2 + 0.8 * state.q : lay.future ? 0.22 : 0;
      o.vis.visible = strength > 0; o.vis.material.opacity = strength;
      o.vis.material.color.set(focus || now ? colors.hl : lay.parts && o.e.part !== 'base' ? partColor(o.e.part) : colors.ink);
      o.vis.material.depthTest = lay.faces;
      o.hid.visible = lay.hidden && lay.faces && (state.detail ? !!focus : strength > 0.1);
      o.hid.material.opacity = 0.75 * Math.max(strength, 0.3);
      o.glow.visible = !!hl; o.glow.material.opacity = 0.95;
      for (const l of [o.vis, o.hid, o.glow]) l.material.clippingPlanes = clipped;
    }
    mark.visible = !!state.mark;
    if (state.mark) { const a = toW(state.mark.a), b = toW(state.mark.b); setPts(mark, a, a.clone().lerp(b, Math.max(0.001, state.mark.q))); mark.material.color.set(colors[state.mark.axis]); }
    planes.visible = !!lay.planes;
    const hlEdge = state.highlight ? edges.get(state.highlight).e : state.mark ? { a: state.mark.a, b: state.mark.b } : null;
    proj.forEach((l, i) => {
      l.visible = !!(lay.guides && lay.planes && hlEdge); if (!l.visible) return;
      const p = i % 2 ? hlEdge.b : hlEdge.a; setPts(l, toW(p), toW(i < 2 ? [p[0], D + off, p[2]] : [p[0], p[1], -off]));
    });
    for (const [side, a] of Object.entries(axisGroups)) a.g.visible = !!lay.axes && side === state.side;
    const k = G.kEye(state.side), kw = new THREE.Vector3(k[0], k[2], -k[1]);
    kArrow.visible = !!state.k && kw.dot(eye) < 0.97;
    kArrow.position.copy(kw.clone().multiplyScalar(128)); kArrow.setDirection(kw.clone().negate()); kArrow.setLength(48, 13, 8);
    renderer.render(scene, camera);
    // תוויות HTML חדות
    const items = [], ax = axisGroups[state.side];
    if (lay.labels) {
      if (!options.omitOrigin && (!state.detail || state.points?.some(q => q.name === 'A'))) items.push({ text: state.side === 'left' ? 'A' : 'A′', p: ax.origin, color: colors.hl, dy: 16, point: !!state.detail });
      if (!state.points && slopeEnd && (!state.done || state.done.has('s1') || state.now?.includes('s1'))) items.push({ text: 'C', p: toW(slopeEnd), color: colors.hl, dy: -12 });
      for (const { name, p } of state.points ?? []) if (name !== 'A' || options.omitOrigin) items.push({ text: name, p: toW(p), color: colors.hl, dy: -12, point: true });
      if (lay.axes) items.push(...ax.tips);
      if (lay.planes) items.push({ text: 'Π₂', p: toW([W + off - 6, D + off, H + off - 6]), color: colors.ink }, { text: 'Π₁', p: toW([W + off - 8, -off + 8, -off]), color: colors.ink });
      if (kArrow.visible) items.push({ text: 'K', p: kw.clone().multiplyScalar(136), color: colors.k });
    }
    labels.innerHTML = items.map(t => {
      const [x, y] = screen(t.p), style = `left:${x.toFixed(1)}px;top:`;
      return `${t.point ? `<i class="anchor3d" style="${style}${y.toFixed(1)}px"></i>` : ''}<span ${t.point ? `data-point="${t.text}" data-point-view="model"` : ''} style="${style}${(y + (t.dy || 0)).toFixed(1)}px;color:${t.color}">⁦${t.text}⁩</span>`;
    }).join('');
  }
  // הקצה הקרוב ביותר לסמן (במרחק מסך)
  function pick(x, y) {
    let best = null, bd = 9;
    for (const [id, o] of edges) {
      if (!o.vis.visible) continue;
      const a = screen(toW(o.e.a)), b = screen(toW(o.e.b)), dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)), d = Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
      const hidden = last && G.isHidden(solid, G.lerp(o.e.a, o.e.b, t), (() => { const e = dirOf(pose.az, pose.el); return [e.x, -e.z, e.y]; })());
      const score = d + (hidden ? 3 : 0); if (score < bd) { bd = score; best = id; }
    }
    return best;
  }
  const raycaster = new THREE.Raycaster();
  function pickFace(x, y) {
    if (options.mergeFaces || !last?.layers.faces) return null;
    raycaster.setFromCamera(new THREE.Vector2(x / size[0] * 2 - 1, 1 - y / size[1] * 2), camera);
    const selection = raycaster.intersectObjects(faces.map(f => f.m), false)
      .find(hit => !last.section?.clipped || slicePlane.distanceToPoint(hit.point) > -1e-6);
    return selection ? faces.find(f => f.m === selection.object).index : null;
  }
  function dispose() {
    scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
    renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); labels.remove();
  }
  return { update, pick, pickFace, dispose, get pose() { return pose; }, redraw: () => last && update(last), canvas: renderer.domElement };
}
