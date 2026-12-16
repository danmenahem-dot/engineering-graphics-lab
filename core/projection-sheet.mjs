import { VIEW_EYE, dist, kEye, lerp, projector, viewLines } from './geometry.mjs?v=0cfa527637';
import { clamp, ease } from './timeline.mjs?v=0cfa527637';
import { ltr } from './drawing.mjs?v=0cfa527637';

const WIDTH = 910, HEIGHT = 710, ORIGIN = [430, 354], GAP = 30;
const titles = { front: 'Π₂ · חזית', top: 'Π₁ · על', side: 'Π₃ · צד שמאל' };
const suffix = { front: '₂', top: '₁', side: '₃' };
const coordinate = x => Number(x.toFixed(2));
const stroke = (a, b, cls, attrs = '') =>
  `<line x1="${coordinate(a[0])}" y1="${coordinate(a[1])}" x2="${coordinate(b[0])}" y2="${coordinate(b[1])}" class="${cls}" ${attrs}/>`;
const label = (p, name, cls = 'dim') => `<text x="${p[0]}" y="${p[1]}" class="${cls}">${ltr(name)}</text>`;
const marker = (p, cls) => `<circle cx="${p[0]}" cy="${p[1]}" r="4" class="${cls}"/>`;
const pin = (p, name, view) => `<g data-point="${name}" data-point-view="${view}">${marker(p, 'pointA')}${label([p[0] + 12, p[1] - 9], name + (suffix[view] ?? ''), 'fold-point')}</g>`;

export function projectionLayout({ W, D, H }) {
  const [x0, y0] = ORIGIN, k = Math.min(3.25, 325 / W, 278 / H, 270 / D);
  const x = u => x0 - GAP - (W - u) * k, y = h => y0 - GAP - h * k;
  const depth = d => GAP + (D - d) * k;
  return {
    front: ([u, , h]) => [x(u), y(h)],
    top: ([u, d]) => [x(u), y0 + depth(d)],
    side: ([, d, h]) => [x0 + depth(d), y(h)],
    miter: ([, d]) => [x0 + depth(d), y0 + depth(d)],
  };
}

const cached = new WeakMap();
export function getProjectionLines(solid) {
  if (!cached.has(solid)) {
    const L = projectionLayout(solid);
    const parts = new Map(solid.edges.map(e => [e.id, e.part]));
    const views = Object.fromEntries(Object.entries(VIEW_EYE).map(([view, eye]) =>
      [view, viewLines(solid, p => p, eye).filter(r => dist(L[view](r.a), L[view](r.b)) > 0.13)
        .map(r => ({ ...r, part: parts.get(r.id) }))]));
    views.iso = viewLines(solid, p => p, kEye('left')).filter(r => r.vis);
    cached.set(solid, views);
  }
  return cached.get(solid);
}

// Each turn at the miter copies the same perpendicular offset from the fold axis.
export function transferGuides(L, point, path = 'side') {
  const f = L.front(point), t = L.top(point), s = L.side(point), m = L.miter(point);
  if (path === 'front') return [['z', s, f], ['x', [f[0], ORIGIN[1]], f]];
  if (path === 'top') return [['y', s, m], ['y', m, t], ['x', f, t]];
  if (path === 'view') return [['y', [s[0], ORIGIN[1]], s], ['z', [ORIGIN[0], s[1]], s]];
  return [['y', t, m], ['y', m, s], ['z', f, s]];
}

function axes() {
  const [x, y] = ORIGIN;
  const arrows = [
    [[34, y], [45, y - 5], [45, y + 5]],
    [[x, 38], [x - 5, 49], [x + 5, 49]],
    [[x, HEIGHT - 21], [x - 5, HEIGHT - 32], [x + 5, HEIGHT - 32]],
    [[WIDTH - 42, y], [WIDTH - 53, y - 5], [WIDTH - 53, y + 5]],
  ];
  return stroke([34, y], [WIDTH - 42, y], 'fold-axis') +
    stroke([x, 38], [x, HEIGHT - 21], 'fold-axis') +
    arrows.map(([tip, a, b]) => stroke(tip, a, 'fold-axis') + stroke(tip, b, 'fold-axis')).join('') +
    stroke(ORIGIN, [x + 303, y + 303], 'fold-miter') +
    label([69, y - 13], '+x · x₁₂') + label([x + 18, 44], '+z') +
    label([WIDTH - 66, y - 13], '+y') + label([x - 20, HEIGHT - 18], '+y') +
    label([x + 61, y + 39], '45°', 'deg') + label([x - 11, y - 11], 'O');
}

export function projectionSVG(topic, { index, t, layers, highlight, free, practice, steps = topic.PROJECTIONS }) {
  const { solid, givenViews = ['front', 'top'] } = topic;
  const L = projectionLayout(solid), views = getProjectionLines(solid), step = steps[index];
  const current = step.projection, finished = free || (step.id === 'finish' && t >= 3);
  const detailed = !!current.measure || !!current.line || current.mark;
  const started = !practice || practice.done || practice.animating;
  const show = { front: new Set(), top: new Set(), side: new Set() };
  const built = { front: [], top: [], side: [] };
  const prior = free ? steps : steps.slice(0, index);
  for (const { projection } of prior) for (const view of projection.show) {
    for (const part of projection.parts) show[view].add(part);
  }
  for (const { projection: { line } } of prior) if (line) built[line.view].push(line);
  const progress = free ? 1 : ease((t - 1.8) / 1.7);
  const drawEdges = (view, hit) => {
    const out = [];
    const active = started && current.line?.view === view ? current.line : null;
    if (!givenViews.includes(view) && (built[view].length || detailed)) {
      for (const r of built[view]) {
        if (r.vis || layers.hidden) out.push(stroke(L[view](r.a), L[view](r.b),
          hit ? 'hit' : r.vis ? 'given' : 'given hid', `data-edge="${r.id}"`));
      }
      if (active && progress > 0 && (active.vis || layers.hidden)) {
        const attrs = `data-edge="${active.id}"`;
        if (!hit) out.push(stroke(L[view](active.a), L[view](lerp(active.a, active.b, progress)),
          active.vis ? 'given hl projection-active' : 'head-hidden active', `${attrs} data-projection-action="${view}"`));
        else if (progress >= 1) out.push(stroke(L[view](active.a), L[view](active.b), 'hit', attrs));
      }
      return out.join('');
    }
    for (const r of views[view]) {
      if (!r.vis && !layers.hidden) continue;
      const final = givenViews.includes(view) || show[view].has(r.part) || finished;
      const building = current.show.includes(view) && current.parts.includes(r.part) ? progress : 0;
      if (!final && !building) continue;
      if (hit && (final || building >= 1)) out.push(stroke(L[view](r.a), L[view](r.b), 'hit', `data-edge="${r.id}"`));
      if (!hit) out.push(stroke(L[view](r.a), L[view](final ? r.b : lerp(r.a, r.b, building)),
        `given ${r.vis ? '' : 'hid'}${!final && r.vis ? ' hl' : ''}`, `data-edge="${r.id}"`));
    }
    return out.join('');
  };
  let svg = finished ? '' : axes();
  for (const [view, position] of Object.entries({ front: [232, 27], side: [640, 27], top: [232, HEIGHT - 18] })) {
    const details = `${titles[view]}${givenViews.includes(view) ? ' · נתון' : ''}`;
    svg += label(position, details, 'title') + drawEdges(view, false);
  }
  const iso = projector(solid).iso('left');
  const isoPoint = p => {
    const [x, y] = iso(p);
    return [786 + x * 1.23, 631 - y * 1.23];
  };
  svg += label([788, 417], topic.givenViews?.length === 0 ? 'איזומטריה נתונה' : 'אותו גוף · איזומטריה', 'title');
  const isoEdges = topic.isoVisibility ? Object.values(topic.isoVisibility).flat().filter(r => r.vis) : views.iso;
  for (const r of isoEdges) svg += stroke(isoPoint(r.a), isoPoint(r.b), 'given mini-edge');
  if (topic.hasK && layers.labels && !finished && !current.points.some(p => p.name === 'A')) {
    const origin = [0, 0, 0];
    for (const view of ['front', 'top', 'side', 'iso']) {
      const map = view === 'iso' ? isoPoint : L[view];
      svg += pin(map(origin), 'A', view);
    }
  }

  if (topic.hasK && layers.labels) {
    const a = L.front([0, 0, solid.H * 0.64]), b = L.top([0, 0, 0]);
    for (const [txt, point, dy] of [['K₂', a, -42], ['K₁', b, 44]]) {
      const start = [point[0] - 36, point[1] + dy], end = [point[0] - 10, point[1] + dy * 0.32];
      const tip = Math.atan2(start[1] - end[1], start[0] - end[0]);
      svg += stroke(start, end, 'karrow') + [-0.43, 0.43].map(v =>
        stroke(end, [end[0] + 8 * Math.cos(tip + v), end[1] + 8 * Math.sin(tip + v)], 'karrow')).join('');
      svg += label([start[0], start[1] + (dy > 0 ? 16 : -7)], txt, 'kl');
    }
  }

  const guideProgress = started ? clamp(t / 1.8) : practice.hint >= 3 ? 0.67 : practice.hint >= 2 ? 0.33 : 0;
  const path = current.path ?? 'side';
  const target = path === 'view' ? 'side' : path;
  if (layers.guides && !free && (detailed || (finished && layers.allGuides))) {
    const completed = new Map();
    for (const { projection } of prior) {
      const measure = projection.measure;
      if (!measure) continue;
      for (const { p } of projection.points) for (const [axis, a, b] of transferGuides(L, p, projection.path ?? 'side')) {
        if (axis === measure.axis) completed.set([axis, ...a, ...b].map(v => typeof v === 'number' ? coordinate(v) : v).join(','), [axis, a, b]);
      }
    }
    for (const [axis,a,b] of completed.values()) svg += stroke(a,b, `fold-guide fold-${axis} bracket-prior-guide`);
  }
  if (layers.guides && !finished && guideProgress > 0 && !current.line) {
    if (layers.allGuides && started && !detailed && !practice) {
      const parts = new Set(current.parts);
      const points = new Map();
      for (const e of solid.edges.filter(e => parts.has(e.part))) for (const p of [e.a, e.b]) {
        points.set(L[target](p).map(coordinate).join(','), p);
      }
      for (const point of points.values()) for (const [axis, a, b] of transferGuides(L, point, path)) {
        svg += stroke(a, b, `fold-guide fold-${axis} fold-all`);
      }
    }
    for (const { name, p } of current.points) {
      const all = transferGuides(L, p, path);
      const segments = current.mark ? [] : current.measure ? all.filter(([axis]) => axis === current.measure.axis) : all;
      const retain = current.measure?.complete ? all.filter(([axis]) => axis !== current.measure.axis) : [];
      for (const [axis, a, b] of retain) {
        svg += stroke(a, b, `fold-guide fold-${axis} bracket-prior-guide`);
      }
      for (const [i, [axis, a, b]] of segments.entries()) {
        const amount = clamp(guideProgress * segments.length - i);
        if (amount > 0) svg += stroke(a, lerp(a, b, amount), `fold-guide fold-${axis}`,
          current.measure ? `data-projection-guide="${axis}"` : '');
      }
      if (layers.labels && guideProgress >= 0.66 && (path === 'side' || path === 'top')) svg += marker(L.miter(p), 'miter-point');
    }
    const measure = current.measure;
    if (measure && (target === 'side' || target === 'front' && measure.axis === 'x')) {
      const { p } = current.points[0];
      const [u, d, z] = p, foot = [u, d, 0];
      const datum = measure.axis === 'z' ? foot : [0, 0, 0];
      const end = measure.axis === 'z' ? [u, d, z] : measure.axis === 'y' ? [0, d, 0] : [u, 0, 0];
      svg += stroke(isoPoint(datum), isoPoint(end), `fold-guide fold-${measure.axis} bracket-source`);
      if (measure.axis !== 'z') {
        svg += stroke(isoPoint(end), isoPoint(foot), 'fold-guide bracket-prior-guide');
        svg += stroke(isoPoint(foot), isoPoint(p), 'fold-guide bracket-prior-guide');
      }
      if (target === 'side' && measure.axis === 'y') {
        svg += stroke([L.side([0, 0, 0])[0], ORIGIN[1]], [L.side(p)[0], ORIGIN[1]], 'fold-guide fold-y');
      }
    }
  }

  if (layers.labels && !finished && (started || current.line || current.measure || current.mark || practice.hint >= 2)) {
    for (const view of ['front', 'top', 'side', 'iso']) {
      if (view === target && !current.line && (guideProgress < 1 || current.measure && !current.measure.complete)) continue;
      if (topic.givenViews?.length === 0 && view !== 'iso' && view !== target && !show[view].size && !built[view].length) continue;
      const project = view === 'iso' ? isoPoint : L[view], pins = new Map();
      for (const { name, p } of current.points) {
        const xy = project(p).map(coordinate);
        const id = xy.join(',');
        const entry = pins.get(id) ?? { xy, names: [] };
        entry.names.push(name);
        pins.set(id, entry);
      }
      for (const { xy, names } of pins.values()) {
        svg += names.length === 1 ? pin(xy, names[0], view) :
          `<g data-point="${names.join(' ')}" data-point-view="${view}">${marker(xy, 'pointA')}${label([xy[0] + 22, xy[1] - 9], names.map(n => n + (suffix[view] ?? '')).join('='), 'fold-point')}</g>`;
      }
    }
  }

  for (const view of Object.keys(titles)) svg += drawEdges(view, true);
  const edge = solid.edges.find(e => e.id === highlight);
  if (edge) for (const view of Object.keys(titles)) {
    if (detailed && !givenViews.includes(view)) {
      for (const r of [...built[view], ...(current.line?.view === view && progress >= 1 ? [current.line] : [])]) {
        if (r.id === edge.id && (r.vis || layers.hidden)) svg += stroke(L[view](r.a), L[view](r.b), r.vis ? 'hlglow' : 'head-hidden active');
      }
      continue;
    }
    if (!givenViews.includes(view) && !show[view].has(edge.part) && !finished && progress < 1) continue;
    const a = L[view](edge.a), b = L[view](edge.b);
    svg += dist(a, b) < 0.1 ? marker(a, 'hlpoint') : stroke(a, b, 'hlglow');
  }
  if (edge) {
    const a = isoPoint(edge.a), b = isoPoint(edge.b);
    svg += dist(a, b) < 0.1 ? marker(a, 'hlpoint') : stroke(a, b, 'hlglow');
  }
  return `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" xmlns="http://www.w3.org/2000/svg">${svg}</svg>`;
}
