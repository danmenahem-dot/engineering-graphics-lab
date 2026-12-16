import { firstBlocker, isHidden, lerp, norm, projector, VIEW_EYE } from './geometry.mjs?v=0cfa527637';
import { dataLines, ON_PAGE, world } from '../topics/lecture7-blocks.mjs?v=0cfa527637';
import { NAMES, SUB } from '../topics/lecture7-data.mjs?v=0cfa527637';
import { toTrueSize } from '../topics/lecture7-sections.mjs?v=0cfa527637';
import { shapeSvg } from './rule-svg.mjs?v=0cfa527637';

const names = { front: 'חזית', top: 'על', side: 'צד שמאל' };
const nz = 1e-6;
const finite = x => (+x.toFixed(2)).toString();
const pt = q => q.map(finite).join(',');
const stroke = (a, b, cls, extra = '') => `<line class="${cls}" x1="${finite(a[0])}" y1="${finite(a[1])}" x2="${finite(b[0])}" y2="${finite(b[1])}" ${extra}/>`;
const txt = (p, text, cls = 'dim') => `<text x="${finite(p[0])}" y="${finite(p[1])}" class="${cls}" direction="${/[א-ת]/.test(text) ? 'rtl' : 'ltr'}">${text}</text>`;
const disk = (p, cls, name, extra = '') => `<g ${extra}><circle class="${cls}" cx="${finite(p[0])}" cy="${finite(p[1])}" r="4.2"/>${name ? txt([p[0]+12, p[1]-7], name, 'fold-point') : ''}</g>`;
const polygon = (p, cls) => `<polygon points="${p.map(pt).join(' ')}" class="${cls}"/>`;
const axisColor = ['x', 'y', 'z'];
const arrow = (a, b, cls) => {
  const d = norm([a[0] - b[0], a[1] - b[1], 0]), v = [d[1], -d[0]];
  return stroke(a,b,cls) + [-1,1].map(q =>
    stroke(b, [b[0]+d[0]*8+q*v[0]*3,b[1]+d[1]*8+q*v[1]*3],cls)).join('');
};

function layout(solid) {
  const { W, D, H } = solid;
  const k = Math.min(3.45, 237 / W, 182 / D, 176 / H);
  const ox = 310, oy = 242, gap = 21;
  const fx = x => ox - gap - (W - x) * k, fz = z => oy - gap - z * k;
  const td = d => gap + (D - d) * k;
  return { k, ox, oy, W, D, H,
    front: ([x,,z]) => [fx(x), fz(z)], top: ([x,y]) => [fx(x), oy + td(y)],
    side: ([,y,z]) => [ox + td(y), fz(z)], miter: ([,y]) => [ox + td(y), oy + td(y)] };
}

function projectGiven(view, p) {
  return view === 'front' ? [p[0],0,p[1]] : view === 'top' ? [p[0],p[1],0] : [0,p[0],p[1]];
}

export function displayedLines(entry, steps, active, showAll) {
  const proj = Object.fromEntries(Object.keys(NAMES).map(view => {
    if (!entry.seen) return [view, []];
    if (entry.kind === 'cut') return [view, entry.slide === 12 || view !== 'side' || showAll ? entry.seen[view] : []];
    const given = dataLines(entry.views[view]).map(([a,b]) => ({
      a: projectGiven(view, world(a)), b: projectGiven(view, world(b)), vis: true, source: true,
    }));
    if (showAll) return [view, entry.seen[view]];
    const additions = steps.flatMap(s => s.stroke?.view === view ? [s.stroke] : []);
    if (active?.stroke?.view === view) additions.push({ ...active.stroke, fresh: true });
    return [view, given.concat(additions)];
  }));
  return proj;
}

function axes(L, iso) {
  const { ox, oy } = L;
  return arrow([ox+246,oy],[22,oy],'fold-axis') +
    arrow([ox,oy],[ox,35],'fold-axis') + arrow([ox,oy],[ox,482],'fold-axis') +
    txt([44,oy-10],'+x · x₁₂') + txt([ox-12,41],'+z') + txt([ox-13,483],'+y') +
    txt([ox+243,oy-9],'+y') + txt([ox+11,oy-11],'O') + (iso ? '' :
      stroke([ox,oy],[ox+197,oy+197],'fold-miter') + txt([ox+54,oy+34],'45°','deg'));
}

function guides(L, s) {
  const p = s.end.p, from = L[s.from](p), to = L[s.view](p);
  const cls = `fold-guide fold-${axisColor[s.axis]}`;
  if (s.type === 'miter-in') return stroke(from, L.miter(p), cls, 'data-progress-guide="true"');
  if (s.type === 'guide' && s.axis === 1) return stroke(L.miter(p), to, cls, 'data-progress-guide="true"');
  return stroke(from, to, cls, 'data-progress-guide="true"');
}

const orderedViews = ['front', 'top', 'side'];
const mid = (a,b) => lerp(a,b,.5);
function drawRay(entry, L, s) {
  const { a,b,view } = s.sight;
  const p = mid(a,b), direction = VIEW_EYE[view], block = firstBlocker(entry.solid,p,direction),
    length = (block?.distance ?? 0) + Math.max(entry.solid.W, entry.solid.D, entry.solid.H) * .16;
  const start = p.map((x,i) => x + direction[i]*length);
  const others = orderedViews.filter(i => i !== view);
  return others.map(v => arrow(L[v](start), L[v](p),'sight-ray') +
    (block ? disk(L[v](block.point), 'occluder', '') : '')).join('');
}

function focusRays(entry, L, s, target) {
  const same = orderedViews.filter(i=>i !== target);
  return same.map(v => {
    const [i,j] = (v === 'front' ? [0,2] : v === 'side' ? [1,2] : [0,1]);
    const dir = VIEW_EYE[target], axis = dir[i] ? i : j;
    const a = s.map((value,q) => q === axis ? value + Math.sign(dir[q])*14 : value);
    return arrow(L[v](a),L[v](s),'sight-ray');
  }).join('');
}

function cutTrace(entry, L) {
  if (entry.kind !== 'cut') return '';
  const { origin, u } = entry.cut;
  const p = v => origin.map((x, i) => x + v * u[i]);
  const a = L.front(p(-35)), b = L.front(p(35));
  const d = norm([b[0]-a[0], b[1]-a[1], 0]);
  const n = [d[1],-d[0]];
  const forward = entry.slide === 12 ? -1 : 1;
  const from = q => [q[0]+n[0]*18*forward,q[1]+n[1]*18*forward];
  return stroke(a,b,'l7-trace') + [a,b].map(q => arrow(from(q),q,'karrow') + txt([q[0]-10,q[1]-10],'A','kl')).join('');
}

function renderTrueSize(cut, rings, previous, active, all, { x,y,k, width = 215, height = 174, label = 'A–A · גודל אמיתי', viewOnly = false, guides = true }) {
  if (!rings.length) return txt([x+width/2,y+height/2], 'המישור אינו חוצה את הגוף', 'title');
  const coords = rings.flatMap(r => r.map(p=>toTrueSize(cut,p)));
  const bounds = [0,1].map(i => [Math.min(0,...coords.map(p=>p[i])),Math.max(0,...coords.map(p=>p[i]))]);
  const scale = Math.min(k, (width-28)/Math.max(1,bounds[0][1]-bounds[0][0]), (height-32)/Math.max(1,bounds[1][1]-bounds[1][0]));
  const map = ([u,v]) => [x + width/2 + (u - (bounds[0][0]+bounds[0][1])/2)*scale, y + height/2 - (v-(bounds[1][0]+bounds[1][1])/2)*scale];
  const projection = p => map(toTrueSize(cut,p));
  const close = pts => 'M '+pts.map(p=>projection(p).map(finite).join(' ')).join(' L ')+' Z';
  let svg = txt([x+width/2,y+10],label,'title');
  const datum = map([0,0]);
  if (!all) svg += stroke([x+7,datum[1]],[x+width-7,datum[1]],'fold-axis') + txt([x+width-5,datum[1]-7],'u') +
    stroke([datum[0],y+24],[datum[0],y+height-5],'fold-axis') + txt([datum[0]+12,y+32],'v');
  const finiteN = v => Number.isFinite(v) ? Math.round(v * 10) / 10 : 0;
  // compass arcs stay on the sheet like every other construction line (dim when earlier, bright when active)
  const compassArcs = (q, axis, cls) => {
    if (Math.abs(q[1]) < 1e-6) return '';
    const r = Math.abs(q[1]) * scale, a = .42, arcAt = sgn => `M ${finiteN(axis[0] - r * Math.sin(a))} ${finiteN(axis[1] - sgn * r * Math.cos(a))} A ${finiteN(r)} ${finiteN(r)} 0 0 ${sgn > 0 ? 1 : 0} ${finiteN(axis[0] + r * Math.sin(a))} ${finiteN(axis[1] - sgn * r * Math.cos(a))}`;
    return `<path class="fold-guide fold-y compass-arc ${cls}" d="${arcAt(1)}"/><path class="fold-guide fold-y compass-arc ${cls}" d="${arcAt(-1)}"/>`;
  };
  const keepGuides = () => previous.filter(s => s.type === 'true-u' || s.type === 'true-v').map(s => {
    const q = toTrueSize(cut,s.end.p), axis = map([q[0],0]);
    return s.type === 'true-u' ? stroke(datum,axis,'fold-guide fold-x prior-guide') : stroke(axis,map(q),'fold-guide fold-y prior-guide') + compassArcs(q, axis, 'prior-guide');
  }).join('');
  if (all) return svg + `<path class="${viewOnly ? 'l7-view-outline' : 'l7-hatched'}" fill-rule="evenodd" d="${rings.map(close).join(' ')}"/>` + (viewOnly || !guides ? '' : keepGuides());
  for (const s of [...previous, ...active ? [active] : []]) {
    if (s.trueStroke) {
      svg += stroke(...s.trueStroke.map(p=>projection(p.p)), active === s ? 'given hl' : 'given', active === s ? 'data-progress-edge="true"' : '');
    }
    if (s.type === 'true-mark') svg += disk(projection(s.end.p),'pointA',s.end.name,active === s ? 'data-progress-point="true"' : '');
  }
  // construction lines of earlier points stay on the sheet, dimmed; the active one is bright
  for (const s of guides ? previous.filter(s => s.type === 'true-u' || s.type === 'true-v') : []) {
    const q = toTrueSize(cut,s.end.p), axis = map([q[0],0]);
    svg += s.type === 'true-u' ? stroke(datum,axis,'fold-guide fold-x prior-guide') : stroke(axis,map(q),'fold-guide fold-y prior-guide') + compassArcs(q, axis, 'prior-guide');
  }
  if (guides && (active?.type === 'true-u' || active?.type === 'true-v')) {
    const q = toTrueSize(cut,active.end.p), axis = map([q[0],0]);
    svg += active.type === 'true-u' ? stroke(datum,axis,'fold-guide fold-x active-guide','data-progress-guide="true"') :
      stroke(axis,map(q),'fold-guide fold-y active-guide','data-progress-guide="true"');
    svg += disk(axis,'miter-point','');
    if (active.type === 'true-v' && Math.abs(q[1]) > 1e-6) {
      // compass: the opening equals the distance from the centre line in the top view, copied to both sides of the auxiliary axis
      const r = Math.abs(q[1]) * scale, a = .42, arcAt = sgn => `M ${finite(axis[0] - r * Math.sin(a))} ${finite(axis[1] - sgn * r * Math.cos(a))} A ${finite(r)} ${finite(r)} 0 0 ${sgn > 0 ? 1 : 0} ${finite(axis[0] + r * Math.sin(a))} ${finite(axis[1] - sgn * r * Math.cos(a))}`;
      svg += `<path class="fold-guide fold-y compass-arc" d="${arcAt(1)}"/><path class="fold-guide fold-y compass-arc" d="${arcAt(-1)}"/>` +
        stroke(axis, [axis[0], axis[1] + (q[1] > 0 ? r : -r)], 'fold-guide fold-y prior-near') + txt([axis[0] + 6, axis[1] + (q[1] > 0 ? -r - 4 : r + 12)], 'מחוגה d', 'dim');
    }
  }
  return svg;
}

function renderIso(entry, L, previous, active, waiting, all, hidden, points, focus, showGuides) {
  const P = projector(entry.solid).iso('left'), [w,d,h] = [L.W,L.D,L.H];
  const domain = [P([0,d,h]),P([w,0,h]), P([w,d,h]), P([0,0,0])];
  const yTop = Math.max(...domain.map(p=>p[1])), x1 = Math.min(...domain.map(p=>p[0])), x2 = Math.max(...domain.map(p=>p[0]));
  const span = Math.min(2.75, 230 / (x2-x1), 170 / yTop);
  const map = p => { const [u,v] = P(p); return [461 + span*(u-(x1+x2)/2),471-span*v]; };
  const A = map([0,0,0]);
  let svg = txt([456,274],'איזומטריה · מבט לפי K שנבחר','title');
  if (!all || active?.type === 'axes') for (const [id, p, opposite, angle] of [
    [0,[w+8,0,0],[-9,0,0],'30°'],[1,[0,d+8,0],[0,-9,0],'150°'],[2,[0,0,h+7],[0,0,-7],'90°'],
  ]) {
    const q = map(p), tail = map(opposite), clr = `fold-${axisColor[id]}`;
    svg += arrow(A,q,`l7-axis ${clr}`) + txt([q[0]+6,q[1]-8], ['−x','−y','+z'][id]+' · '+angle,'deg');
    if (active?.type === 'axes') svg += stroke(A,tail,`fold-guide ${clr}`) +
      txt([tail[0]+(id === 0 ? -10 : 10),tail[1]+4],['+x','+y','−z'][id],'deg');
  }
  if (active?.type === 'axes') {
    svg += stroke([A[0]-18,A[1]],[A[0]+50,A[1]],'proto0') + txt([A[0]+62,A[1]+4],'0°','deg') +
      txt([475,301],'120° בין הקרניים החיוביות','dim');
  }
  const strat = ['iso-dims','iso-box','iso-ticks'];
  const seenStrat = [...previous, ...active ? [active] : []].filter(s => strat.includes(s.type));
  if (!all && seenStrat.length) {
    const corners = [0,1].flatMap(i => [0,1].flatMap(j => [0,1].map(k => [i*w, j*d, k*h])));
    for (const a of corners) for (const b of corners) {
      const diff = [0,1,2].filter(i => a[i] !== b[i]);
      if (diff.length === 1 && a[diff[0]] < b[diff[0]]) svg += stroke(map(a), map(b), 'fold-guide l7-box');
    }
    if (active && ['iso-dims','iso-box'].includes(active.type)) {
      const lab = (p, t) => { const q = map(p); svg += txt([q[0]+8,q[1]-8], t, 'deg'); };
      const u = active.unit ?? 1, f = v => +(v / u).toFixed(2);
      lab([w/2,0,0], 'W = ' + f(w)); lab([0,d/2,0], 'D = ' + f(d)); lab([0,0,h/2], 'H = ' + f(h));
    }
    const stopsStep = [...seenStrat].reverse().find(s => s.stops);
    if (stopsStep && (active?.type === 'iso-ticks' || previous.some(s => s.type === 'iso-ticks'))) {
      const tick = (axis, v) => { const p = [0,0,0]; p[axis] = v * (stopsStep.unit ?? 1); const q = map(p), e = [...p]; e[0] += axis === 2 ? w*.04 : 0; e[2] += axis === 2 ? 0 : -h*.04;
        svg += stroke(q, map(e), `l7-tick fold-${axisColor[axis]}`) + txt([map(e)[0]-4, map(e)[1]+13], String(v), 'deg'); };
      for (const axis of [0,1,2]) for (const v of stopsStep.stops[axis]) tick(axis, v);
    }
  }
  const prior = new Set(previous.flatMap(s => s.isoEdge ? [s.isoEdge] : []));
  for (const [id, segments] of entry.iso.spans) for (const r of segments) {
    const fresh = active?.isoEdge === id;
    if ((!all && !fresh && !prior.has(id)) || (!r.vis && (all || !hidden))) continue;
    svg += stroke(map(r.a),map(r.b),`given ${r.vis ? '' : 'hid'}${fresh || focus === id ? ' hl' : ''}`,fresh ? 'data-progress-edge="true"' : '') +
      stroke(map(r.a),map(r.b),'hit',`data-select-edge="${id}" data-view="iso"`);
  }
  if (showGuides) {
    const ink = ({ a, b, axis }, current) => stroke(map(a.p), map(b.p),
      `fold-guide fold-${axisColor[axis]} ${current ? 'active-guide' : 'prior-guide'}`,
      current ? 'data-progress-guide="true"' : '');
    for (const step of previous) {
      if (step.type === 'iso-guide') svg += ink(step.guide, false);
    }
    if (active?.type === 'iso-guide') svg += ink(active.guide, true);
  }
  for (const p of points) svg += disk(map(p.p),'pointA',p.name,`data-select-point="${p.name}" data-point-view="iso"`);
  return svg;
}

export function lectureDrawing(entry, state) {
  const { active, waiting, previous, points, outlineAll, final, iso, hidden, layers, focus, face, section, choice, selectable } = state;
  if (entry.kind === 'example') {
    const actual = section ?? (active?.type === 'example-cut' || active?.type === 'example-finish' || outlineAll ? { cut: entry.cut, rings: entry.rings } : null);
    return `<svg class="l7-diagram" viewBox="0 0 570 295" aria-label="תוצאת חתך סכמטית">${hatch()}${actual
      ? renderTrueSize(actual.cut,actual.rings,[],null,true,{x:145,y:25,k:6,width:280,height:230,viewOnly:actual.viewOnly,label:actual.label ?? 'גאומטריית החתך · דגם סכמטי'})
      : txt([285,151],'זהה את כיוון החץ ואת מישור החיתוך באיור המקורי','title')}</svg>`;
  }
  const L = layout(entry.solid), lines = displayedLines(entry, iso ? [] : previous, iso ? null : active, outlineAll || iso);
  const omitMiter = iso || final || section?.temporary || (active ?? waiting)?.type?.startsWith('true-');
  let out = hatch() + axes(L,omitMiter) + cutTrace(entry,L);
  const viewOrigins = {front:[155,27],side:[457,27],top:[155,500]};
  for (const view of orderedViews) {
    const label = `${NAMES[view]} · ${names[view]}${entry.slide === 13 && view === 'side' && !outlineAll ? ' · לבדיקה בסוף' : ''}`;
    out += txt(viewOrigins[view],label,'title');
    if (face) out += polygon(face.v.map(L[view]), 'l7-face');
    for (const r of lines[view]) {
      if (!r.vis && !hidden) continue;
      const a=L[view](r.a), b=L[view](r.b), selected = focus && (r.id === focus || r.source && overlapsSource(entry,view,r,focus));
      const cl = 'given' + (!r.vis ? ' hid' : '') + (r.fresh || selected ? ' hl' : '');
      out += stroke(a,b,cl,r.fresh ? 'data-progress-edge="true"' : '') + stroke(a,b,'hit',
        `data-select-edge="${r.id ?? sourceEdge(entry,view,r) ?? ''}" data-view="${view}"`);
    }
  }
  const locating = active ?? (['mark','cut-mark','guide','miter-in'].includes(waiting?.type) ? waiting : null);
  const GUIDE_TYPES = ['guide','miter-in','cut-guide'];
  if (!iso && layers.guides) {
    // Every construction line built so far stays on the sheet. The line being drawn now is bright; earlier ones are dimmed, and those of the same point a bit less.
    const here = locating?.end?.name;
    for (const prior of previous.filter(s => GUIDE_TYPES.includes(s.type) && s.end))
      out += guides(L,prior).replace('data-progress-guide="true"','').replace('fold-guide', `fold-guide prior-guide${prior.view === locating?.view && prior.end.name === here ? ' prior-near' : ''}`);
    if (GUIDE_TYPES.includes(active?.type)) out += guides(L,active).replace('fold-guide','fold-guide active-guide');
    const withMiter = [...previous, ...active ? [active] : []].some(s => GUIDE_TYPES.includes(s.type) && s.axis === 1 && s.end?.name === here);
    if (locating?.end && withMiter) out += disk(L.miter(locating.end.p),'miter-point','');
  }
  if (!iso && layers.guides && active?.type === 'true-v') {
    const p = active.end.p, mid = [p[0], entry.solid.D / 2, 0], d = Math.abs(p[1] - mid[1]) / 24 * 5, a = L.top(mid), b = L.top([p[0], p[1], 0]);
    out += stroke(a, b, 'fold-guide fold-y dim-now') + disk(a,'miter-point','') + txt([b[0] + 8, (a[1] + b[1]) / 2 + 3], `d=${Math.round(d * 10) / 10}`, 'dim');
  }
  if (!iso && layers.guides && active?.sight) out += drawRay(entry,L,active);
  if (layers.guides && active?.type === 'iso-guide') {
    const { a,b,from,axis } = active.guide;
    out += stroke(L[from](a.p),L[from](b.p),`l7-source fold-${axisColor[axis]}`);
  }
  const pointViews = new Map();
  for (const p of points) {
    for (const view of orderedViews) {
      if (p.omit?.includes(view)) continue;
      const q = L[view](p.p), k = view + pt(q);
      const pair = pointViews.get(k) ?? { q, view, terms: [] };
      pair.terms.push(p); pointViews.set(k,pair);
    }
  }
  for (const { q, view, terms } of pointViews.values()) {
    const label = terms.map(p=>p.name + SUB[view]).join('=');
    const selected = terms.some(p=>choice?.name === p.name);
    const mark = ['mark','cut-mark'].includes(active?.type) && active?.view === view && terms.some(p=>p.name === active?.end?.name);
    out += disk(q, selected ? 'l7-selected' : 'pointA',label,
      `data-select-point="${terms[0].name}" data-point-view="${view}"${mark ? ' data-progress-point="true"' : ''}`);
    if (selected && layers.guides && selectable) out += focusRays(entry,L,terms[0].p,view);
  }
  if (iso) out += renderIso(entry,L,previous,active,waiting,final,hidden,
    points.filter(p=> !p.omit?.includes('iso')),focus,layers.guides);
  else if (entry.kind === 'cut') {
    for (const step of [...previous,...active ? [active] : []]) {
      const r = step.cutStroke;
      if (!r) continue;
      const view = step.view;
      for (const q of r.runs ?? [r]) {
        if (!q.vis && !hidden) continue;
        out += stroke(L[view](q.a),L[view](q.b),`l7-cut-line${q.vis ? '' : ' hid'}`,
          step === active ? 'data-progress-edge="true"' : '');
      }
    }
    if (outlineAll && entry.slide === 13) for (const ring of entry.rings) {
      for (const [i,p] of ring.entries()) {
        const q = ring[(i+1)%ring.length];
        for (const view of ['side']) {
          const visible = !isHidden(entry.solid,mid(p,q),VIEW_EYE[view]);
          if (visible || hidden) out += stroke(L[view](p),L[view](q),`l7-cut-line${visible ? '' : ' hid'}`);
        }
      }
    }
    const cut = section ?? { cut: entry.cut, rings: entry.rings };
    const placement = { x:373, y:286, k:L.k, width:223, height:191, guides:layers.guides };
    if (entry.id === 'cut-13') {
      if (final || outlineAll || section?.temporary) out += renderTrueSize(cut.cut, cut.rings, [], null, true, { ...placement, label: 'A–A · תוצאת החתך', guides: false });
    } else out += renderTrueSize(cut.cut, cut.rings, previous, active, final || !!section?.temporary, placement);
  } else if (section?.temporary) out += renderTrueSize(section.cut,section.rings,[],null,true,{x:373,y:286,k:L.k,width:223,height:191});
  return `<svg class="l7-diagram" viewBox="0 0 620 512" role="img" aria-label="שרטוט פרוס עם קווי עזר, נקודות וקווי פתרון">${out}</svg>`;
}

const hatch = () => `<defs><pattern id="lecture7Hatch" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="#dfe7f1" stroke-width="1"/></pattern></defs>`;

// Resolve a portion of a given stroke to the actual edge under the pointer.
function overlapsSource(entry, view, given, edge) {
  const [a,b] = [ON_PAGE[view](given.a),ON_PAGE[view](given.b)];
  const span = b.map((x,i)=>x-a[i]), signed = p => (p[0]-a[0])*span[1]-(p[1]-a[1])*span[0];
  return entry.seen[view].some(r => {
    if (r.id !== edge) return false;
    const [u,v] = [ON_PAGE[view](r.a),ON_PAGE[view](r.b)];
    if (Math.abs(signed(u))>nz || Math.abs(signed(v))>nz) return false;
    const i = span[0] ? 0 : 1;
    return Math.min(Math.max(u[i],v[i]),Math.max(a[i],b[i])) - Math.max(Math.min(u[i],v[i]),Math.min(a[i],b[i])) > nz;
  });
}
function sourceEdge(entry, view, r) {
  return entry.seen[view].find(q=>q.vis && overlapsSource(entry,view,r,q.id))?.id;
}

export function actualFold(entry, shown, fold, points, pose) {
  if (!entry.seen) return '';
  const t = fold*Math.PI/180, { W,D,H } = entry.solid;
  const transforms = {
    front: ([x,,z]) => [x,D,z],
    top: ([x,y]) => [x,D-(D-y)*Math.cos(t),-(D-y)*Math.sin(t)],
    side: ([,y,z]) => [W+(D-y)*Math.sin(t),D-(D-y)*Math.cos(t),z],
  };
  const windows = {front:[[0,D,0],[W,D,0],[W,D,H],[0,D,H]],top:[[0,0,0],[W,0,0],[W,D,0],[0,D,0]],side:[[W,0,0],[W,D,0],[W,D,H],[W,0,H]]};
  const data = { faces:[],lines:[],points:[] };
  for (const v of orderedViews) {
    data.faces.push({v:windows[v].map(transforms[v]),style:`plane-${v}`});
    for (const r of shown[v]) data.lines.push({a:transforms[v](r.a),b:transforms[v](r.b),style:r.vis ? 'object' : 'hidden'});
    const center = windows[v][0].map((_,i)=>windows[v].reduce((n,p)=>n+p[i],0)/4);
    data.points.push({p:transforms[v](center),name:NAMES[v]});
    points.filter(p=>!p.omit?.includes(v)).forEach(p=>data.points.push({p:transforms[v](p.p), name:p.name+SUB[v]}));
  }
  for (const p of points) if (!p.omit?.length) for (const v of orderedViews) {
    data.lines.push({a:p.p,b:transforms[v](p.p),style:'guide'});
  }
  return shapeSvg(data,'space',pose,{demo:'fold'});
}
