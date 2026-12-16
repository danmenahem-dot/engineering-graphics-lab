// דף השרטוט ב־SVG: Π₂ ו־Π₁ (נתון, עם K₂ ו־K₁) והאיזומטריה הנבנית. פונקציה טהורה של המצב.
import * as G from './geometry.mjs?v=0cfa527637';
import { construction, ease, clamp, PHASES } from './timeline.mjs?v=0cfa527637';

export const VB = { w: 1000, h: 780 };
export const AXIS_COLOR = { x: 'var(--cx)', y: 'var(--cy)', z: 'var(--cz)' };
const K = 3.1, X0 = 78, Y12 = 330, GAP = 16, KI = 3.2;

export function layout(solid, side = 'left') {
  const P = G.projector(solid), iso = P.iso(side), o = [side === 'left' ? 650 : 690, 668];
  return {
    front: p => { const [a, b] = P.front(p); return [X0 + K * a, Y12 - GAP - K * b]; },
    top: p => { const [a, b] = P.top(p); return [X0 + K * a, Y12 + GAP - K * b]; },
    iso: p => { const [a, b] = iso(p); return [o[0] + KI * a, o[1] - KI * b]; },
  };
}
const cache = new WeakMap();
function views(solid, side) {
  const variants = cache.get(solid) ?? {};
  if (!variants[side]) {
    const P = G.projector(solid);
    variants[side] = { front: G.viewLines(solid, p => p, G.VIEW_EYE.front), top: G.viewLines(solid, p => p, G.VIEW_EYE.top), side: G.viewLines(solid, p => p, G.VIEW_EYE.side), iso: solid.edges.flatMap(e => G.runs(solid, e, G.kEye(side), 96)), P };
    cache.set(solid, variants);
  }
  return variants[side];
}
const f = n => Math.round(n * 10) / 10;
const line = (a, b, cls, extra = '') => `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" class="${cls}" ${extra}/>`;
const text = (t, p, cls = 'lbl', extra = '') => `<text x="${f(p[0])}" y="${f(p[1])}" class="${cls}" ${extra}>${t}</text>`;
const circle = (p, r, cls) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${r}" class="${cls}"/>`;
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function arrow(a, b, cls, head = 11) {
  const g = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return line(a, b, cls) + [-0.42, 0.42].map(d => line(b, [b[0] - head * Math.cos(g + d), b[1] - head * Math.sin(g + d)], cls)).join('');
}
export const ltr = s => `⁦${s}⁩`;

function compass(a, b, color) {
  const m = lerp2(a, b, 0.5), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let n = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]; if (n[1] > 0) n = [-n[0], -n[1]];
  const h = Math.max(52, len * 0.5), hinge = [m[0] + n[0] * h, m[1] + n[1] * h];
  return `<g class="compass">${line(hinge, a, 'leg')}${line(hinge, b, 'leg')}${line(a, b, 'span', `style="stroke:${color}"`)}${line(hinge, [hinge[0] + n[0] * 18, hinge[1] + n[1] * 18], 'leg')}${circle(hinge, 6, 'hinge')}${[a, b].map(p => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="4.5" style="fill:${color}"/>`).join('')}</g>`;
}

export function caption(solid, side, steps, c) {
  const cur = c.current;
  if (!cur) return c.step.edges.length && c.q < 1 ? { n: '④', text: c.step.drawCaption ?? 'משרטטים את הקווים דרך הנקודות שסומנו', color: 'var(--ink)' } : null;
  const ax = G.signedAxis(solid, side, cur.to[0], cur.to[1]), color = AXIS_COLOR[ax[1]], head = cur.n > 1 ? `${cur.j + 1}/${cur.n} · ` : '';
  const view = { front: 'Π₂', top: 'Π₁' }[cur.view];
  const t = { open: ['①', `${head}פותחים את המחוגה ב־${view}: ${cur.label}`], travel: ['②', `${head}מעבירים לאיזומטריה בלי לשנות את הפתח`], mark: ['③', `${head}מסמנים לאורך ${ltr(ax)}`] }[cur.phase];
  return { n: t[0], text: t[1], color };
}

// state: {index, t, side, highlight, layers, practice:{source, target} | null}
export function drawSheet(solid, steps, state) {
  const side = state.side || 'left', L = layout(solid, side), V = views(solid, side), lay = state.layers || {};
  const c = construction(steps, state.index, state.t), hl = state.highlight, free = state.free;
  const detail = state.detail;
  const exact = side === 'left' && state.isoVisibility;
  const isoLines = exact ? [...V.iso.filter(r => !exact[r.id]), ...Object.values(exact).flat()] : V.iso;
  const id = i => steps.findIndex(s => s.id === i);
  let s = '';
  // ---------- המבטים הנתונים ----------
  s += line([20, Y12], [X0 + K * solid.W + 44, Y12], 'axis12') + text('x₁₂', [30, Y12 - 8], 'dim');
  s += text('Π₂ · חזית', [X0 + K * solid.W / 2, 36], 'title') + text('Π₁ · על', [X0 + K * solid.W / 2, VB.h - 138], 'title');
  for (const v of ['front', 'top']) for (const r of V[v]) {
    const a = L[v](r.a), b = L[v](r.b); if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5) continue;
    s += line(a, b, `given ${r.vis ? 'vis' : 'hid'}${hl === r.id ? ' hl' : ''}`, `data-edge="${r.id}"`);
  }
  for (const v of ['front', 'top']) for (const r of V[v]) { const a = L[v](r.a), b = L[v](r.b); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.5) s += line(a, b, 'hit', `data-edge="${r.id}"`); }
  if (hl) for (const v of ['front', 'top']) {
    const e = solid.edges.find(x => x.id === hl), a = L[v](e.a), b = L[v](e.b);
    s += Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5 ? circle(a, 8, 'hlpoint') : line(a, b, 'hlglow');
  }
  const left = side === 'left', a2 = L.front([left ? 0 : solid.W, 0, 0]), a1 = L.top([left ? 0 : solid.W, 0, 0]), sg = left ? -1 : 1;
  const an = left ? 'A' : 'A′';
  if (!detail || detail.start?.name !== 'A') s += circle(a2, 4.5, 'pointA') + text(an + '₂', [a2[0] + sg * 20, a2[1] + 4], 'ptl') + circle(a1, 4.5, 'pointA') + text(an + '₁', [a1[0] + sg * 20, a1[1] + 4], 'ptl');
  // חצי K: K₂ יורד אל הגוף מהצד של העין; K₁ עולה אל הגוף מלפנים
  const ex = left ? X0 : X0 + K * solid.W;
  const k2a = [ex + sg * 52, Y12 - GAP - K * 68], k2b = [ex + sg * 14, Y12 - GAP - K * 56];
  const k1a = [ex + sg * 52, Y12 + GAP + K * solid.D + 42], k1b = [ex + sg * 14, Y12 + GAP + K * solid.D + 6];
  const on = k => steps[state.index].id === k && !free ? ' on' : '';
  if (state.hasK !== false) s += arrow(k2a, k2b, 'karrow' + on('k2')) + text('K₂', [k2a[0] + sg * 6, k2a[1] - 10], 'kl') + arrow(k1a, k1b, 'karrow' + on('k1')) + text('K₁', [k1a[0] + sg * 6, k1a[1] + 17], 'kl');
  s += line([440, 20], [440, VB.h - 20], 'divider') + text(`איזומטריה${state.hasK === false ? '' : ' לפי K'} · ${G.axisSystem(solid, side).name}`, [720, 36], 'title');

  // ---------- איזומטריה ----------
  const sys = G.axisSystem(solid, side), O = L.iso(sys.origin);
  const firstAxes = id('system') >= 0 ? id('system') : id('axes');
  const showAxes = free || state.index >= firstAxes;
  const checking = free || (steps[state.index].id === 'check');
  const clean = free ? 1 : checking ? c.q : 0;
  if (showAxes && lay.axes !== false) {
    const grow = free || state.index > firstAxes ? 1 : ease(state.t / 2.5);
    for (const [key, dir] of [['x', sys.x], ['y', sys.y], ['z', sys.z]]) {
      const sign = key === 'z' ? 1 : -1;                       // לאיזה סימן הגוף נמשך
      const len = key === 'x' ? solid.W : key === 'y' ? solid.D : solid.H;
      const body = L.iso(G.add(sys.origin, G.mul(dir, sign * (len + 14) * grow)));
      s += arrow(O, body, 'ax', 9).replaceAll('class="ax"', `class="ax" style="stroke:${AXIS_COLOR[key]}"`);
      if (grow > 0.9) s += text(ltr((sign > 0 ? '+' : '−') + key), [body[0], body[1] - 8], 'axl', `style="fill:${AXIS_COLOR[key]}"`);
      if (key !== 'z') { const pos = L.iso(G.add(sys.origin, G.mul(dir, 22 * grow))); s += line(O, pos, 'axpos', `style="stroke:${AXIS_COLOR[key]}"`); if (grow > 0.9) s += text(ltr('+' + key), [pos[0] + (pos[0] < O[0] ? -16 : 16), pos[1] + 14], 'axl', `style="fill:${AXIS_COLOR[key]}"`); }
    }
    if (!free && steps[state.index].id === 'axes') {
      s += line([O[0] - 150, O[1]], [O[0] + 170, O[1]], 'proto0') + text('0°', [O[0] + 188, O[1] + 5], 'dim');
      const p = ease((state.t - 1) / 2);
      for (const [deg, r] of [[30, 74], [90, 52], [150, 96]]) {
        if (p < 0.05) continue;
        const end = deg * p * Math.PI / 180, sx = O[0] + r, ex2 = O[0] + r * Math.cos(end), ey2 = O[1] - r * Math.sin(end);
        s += `<path class="arc" d="M ${f(sx)} ${f(O[1])} A ${r} ${r} 0 0 0 ${f(ex2)} ${f(ey2)}"/>`;
        if (p > 0.95) s += text(deg + '°', [O[0] + (r + 17) * Math.cos(deg * Math.PI / 360 * 1.55), O[1] - (r + 17) * Math.sin(deg * Math.PI / 360 * 1.55)], 'deg');
      }
    }
  }
  // קווי בנייה
  const doneSet = free ? new Set(solid.edges.map(e => e.id)) : new Set(c.doneEdges);
  const headEdges = new Set(steps.flatMap(s => s.detail?.edges ?? (s.detail?.edge ? [s.detail.edge] : [])));
  for (const e of solid.edges) {
    const isDone = doneSet.has(e.id), isNow = c.drawing.includes(e.id) && !free;
    if (!isDone && !isNow) continue;
    const a = L.iso(e.a), b = L.iso(e.b);
    if (clean >= 1) continue;
    if (headEdges.has(e.id)) {
      if (isNow && c.q <= 0) continue;
      const limit = isNow ? c.q : 1, length = G.dist(e.a, e.b);
      const fragments = isoLines.filter(r => r.id === e.id).map(r => {
        if (!r.vis && !lay.hidden) return '';
        const start = G.dist(e.a, r.a) / length, end = G.dist(e.a, r.b) / length;
        if (limit <= start) return '';
        const b = G.lerp(r.a, r.b, clamp((limit - start) / (end - start)));
        const cls = r.vis ? `build${isNow ? ' now' : ''}` : `head-hidden${isNow ? ' active' : ''}`;
        return line(L.iso(r.a), L.iso(b), cls, `data-edge="${e.id}" data-visibility="${r.vis ? 'visible' : 'hidden'}" style="opacity:${1 - clean}"`);
      }).join('');
      s += isNow ? `<g data-action-edge="${e.id}">${fragments}</g>` : fragments;
    } else s += line(a, isNow ? lerp2(a, b, c.q) : b, `build${isNow ? ' now' : ''}`, `data-edge="${e.id}" style="opacity:${(1 - clean) * (detail ? 0.4 : 1)}"`);
  }
  if (clean > 0) for (const r of isoLines) {
    if (r.vis) s += line(L.iso(r.a), L.iso(r.b), 'final', `data-edge="${r.id}" style="opacity:${clean}"`);
    else if (free && lay.hidden) s += line(L.iso(r.a), L.iso(r.b), 'isohid', `data-edge="${r.id}"`);
  }
  if (detail?.breaks && state.revealed && lay.labels && c.q >= 1) {
    for (const point of detail.breaks) s += circle(L.iso(point), 4, 'miter-point');
  }
  for (const e of solid.edges) if (doneSet.has(e.id) || c.drawing.includes(e.id) && (!detail || c.q >= 1)) s += line(L.iso(e.a), L.iso(e.b), 'hit', `data-edge="${e.id}"`);
  if (hl) { const e = solid.edges.find(x => x.id === hl); s += line(L.iso(e.a), L.iso(e.b), 'hlglow'); }
  // העברות
  if (!free) {
    const shownTransfers = detail ? [...new Set([...(detail.leading ?? []), ...c.doneTransfers])] : c.doneTransfers;
    if (lay.guides !== false && clean < 1) for (const t of shownTransfers) {
      const col = AXIS_COLOR[G.signedAxis(solid, side, t.to[0], t.to[1])[1]], now = c.step.transfers.includes(t);
      s += line(L.iso(t.to[0]), L.iso(t.to[1]), 'mark' + (now && !detail ? ' now' : ''), `style="stroke:${col};opacity:${(1 - clean) * (now ? 1 : 0.45)}"${detail && now ? ' data-action-guide="true"' : ''}`);
      if (now) for (const p of detail?.guideOnly ? [t.to[0]] : t.to) s += `<circle cx="${f(L.iso(p)[0])}" cy="${f(L.iso(p)[1])}" r="6" class="tick" style="stroke:${col}"/>`;
    }
    const pr = state.practice;
    if (pr && pr.transfer) {
      const t = pr.transfer;
      if (pr.source) s += line(L[t.view](t.from[0]), L[t.view](t.from[1]), 'srcglow');
      if (pr.target) s += circle(L.iso(t.to[0]), 11, 'target');
    }
    const cur = c.current;
    if (detail && (state.revealed || pr?.source) && lay.guides !== false) {
      for (const [view, a, b] of detail.references ?? []) s += line(L[view](a), L[view](b), 'head-datum');
      const t = c.step.transfers[0];
      if (t && !cur) {
        const color = AXIS_COLOR[G.signedAxis(solid, side, ...t.to)[1]];
        s += line(L[t.view](t.from[0]), L[t.view](t.from[1]), 'srcline', `style="stroke:${color}" data-measure-source="${t.view}"`);
      }
      if (t) for (const [a, b] of detail.witnesses ?? []) {
        const axis = G.signedAxis(solid, side, ...t.to)[1];
        s += line(L[t.view](a), L[t.view](b), 'head-witness', `style="stroke:${AXIS_COLOR[axis]}"`);
      }
    }
    if (cur && (!pr || pr.animating) && (!detail || lay.guides !== false)) {
      const color = AXIS_COLOR[G.signedAxis(solid, side, cur.to[0], cur.to[1])[1]];
      const sa = L[cur.view](cur.from[0]), sb = L[cur.view](cur.from[1]), da = L.iso(cur.to[0]), db = L.iso(cur.to[1]);
      s += line(sa, sb, 'srcline', `style="stroke:${color}"${detail ? ` data-measure-source="${cur.view}"` : ''}`);
      const m = ease((cur.u - PHASES.open) / (PHASES.travel - PHASES.open));
      s += compass(lerp2(sa, da, m), lerp2(sb, db, m), color);
      if (cur.phase === 'mark') { const q = ease((cur.u - PHASES.travel) / 0.2); s += line(da, lerp2(da, db, q), detail ? 'mark' : 'mark now', `style="stroke:${color}"${detail ? ' data-action-guide="true"' : ''}`); for (const p of detail?.guideOnly ? [da] : [da, db]) s += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${6 + 5 * (1 - clamp(q))}" class="tick" style="stroke:${color}"/>`; }
    }
  }
  if (!detail || detail.start?.name !== 'A') s += circle(O, 5, 'pointA') + text(an, [O[0], O[1] + 24], 'ptl');
  const slopeEnd = solid.edges.find(e => e.id === 's1')?.b;
  if (!state.points && slopeEnd && showAxes && (free || state.index >= id('C')) && (free || c.doneEdges.includes('s1') || c.drawing.includes('s1')) && clean < 0.5) { const C = L.iso(slopeEnd); s += circle(C, 4.5, 'pointA') + text('C', [C[0] + 13, C[1] - 8], 'ptl'); }
  if (lay.labels && state.points?.length) {
    const sideMap = p => { const [d, h] = V.P.side(p); return [274 + d * 1.35, 762 - h * 1.35]; };
    s += text('Π₃ · צד שמאל', [324, 630], 'title');
    for (const r of V.side) {
      if (!r.vis && !lay.hidden) continue;
      const a = sideMap(r.a), b = sideMap(r.b);
      if (G.dist(a, b) > 0.12) s += line(a, b, `given mini-edge${r.vis ? '' : ' hid'}`);
    }
    if (detail?.sightRay && state.revealed && lay.guides !== false) {
      const [a, b] = detail.sightRay.map(sideMap);
      s += arrow(a, b, 'sight-ray', 6);
      s += line(L.iso(detail.start.p), L.iso(detail.target.p), 'fold-guide fold-y');
    }
    for (const [view, project, suffix] of [['front', L.front, '₂'], ['top', L.top, '₁'], ['side', sideMap, '₃'], ['iso', L.iso, '']]) {
      const pins = new Map();
      for (const { name, p } of state.points) {
        const xy = project(p).map(f), key = xy.join(',');
        const entry = pins.get(key) ?? { xy, names: [] };
        entry.names.push(name);
        pins.set(key, entry);
      }
      for (const { xy, names } of pins.values()) {
        const starting = detail?.start && names.length === 1 && names[0] === detail.start.name;
        const target = detail?.target && names.includes(detail.target.name);
        const labelXY = detail ? [xy[0] + (starting ? -19 : 22), xy[1] + (starting ? 17 : -11)] : [xy[0] + 14, xy[1] - 9];
        s += `<g data-point="${names.join(' ')}" data-point-view="${view}"${target ? ' data-target-point="true"' : ''}>${circle(xy, 4.5, starting ? 'head-start' : 'pointA')}${text(ltr(names.map(name => name + suffix).join('=')), labelXY, 'fold-point')}</g>`;
      }
    }
  }
  // כיתוב פעולה
  const cap = free || (state.practice && !state.practice.animating) ? null : caption(solid, side, steps, c);
  if (cap) s += `<g class="cap"><rect x="458" y="56" width="526" height="46" rx="10" style="stroke:${cap.color}"/><text x="721" y="86" class="captext" direction="rtl"><tspan style="fill:${cap.color}">${cap.n}</tspan> ${cap.text}</text></g>`;
  return s;
}

export function sheetSVG(solid, steps, state, viewBox = `0 0 ${VB.w} ${VB.h}`) {
  return `<svg viewBox="${viewBox}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">${drawSheet(solid, steps, state)}</svg>`;
}
