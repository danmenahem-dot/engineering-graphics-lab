import { VIEWS } from './rule-model.mjs?v=0cfa527637';

function camera({ az, el, scale = 1 }) {
  const theta = az * Math.PI / 180, phi = el * Math.PI / 180;
  return ([x, y, z]) => {
    const depth = Math.sin(theta) * x - Math.cos(theta) * y;
    return [scale * (Math.cos(theta) * x + Math.sin(theta) * y),
      scale * (depth * Math.sin(phi) - z * Math.cos(phi)),
      depth * Math.cos(phi) + z * Math.sin(phi)];
  };
}

const label = ([x, y], words, cls = '') => `<text x="${x}" y="${y}" class="${cls}">${words}</text>`;
const stroke = ([x, y], [a, b], style) => `<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" class="${style}"/>`;
const marker = ([x, y], name, style) => `<circle cx="${x}" cy="${y}" r="3.4" class="${style}"/>${name ? label([x + 8, y - 7], name) : ''}`;
const polygon = (p, cls) => `<polygon points="${p.map(v => v.slice(0, 2).join(',')).join(' ')}" class="${cls}"/>`;
const root = body => `<svg viewBox="0 0 230 158" aria-hidden="true">${body}</svg>`;

function miterSvg({ depth, angle, out, z, x }) {
  const f = [118, 77], s = [f[0] + out, f[1] + depth], b = [f[0] + out, f[1] - z];
  const m = [f[0] - (95 - x), s[1]], a = [m[0], b[1]];
  const tangent = Math.tan(angle * Math.PI / 180);
  const end = Math.min(88, 55 / tangent);
  return root(stroke([18, f[1]], [215, f[1]], 'axis') + stroke([f[0], 13], [f[0], 143], 'axis') +
    stroke(f, [f[0] + end, f[1] + end * tangent], 'diagonal') +
    stroke(m, s, 'guide-y') + stroke(s, b, 'guide-y') + stroke(a, b, 'guide-z') +
    marker(b, 'B₃', 'object') + marker(a, 'B₂', 'object') + marker(m, 'B₁', 'object') +
    label([f[0] + 20, f[1] + 15], angle + '°') + label([36, 146], 'Π₁') + label([36, 18], 'Π₂') + label([199, 18], 'Π₃'));
}

export function shapeSvg(data, view, pose, rule) {
  const show = item => !item.views || item.views.includes(view);
  const project = view === 'space' ? camera(pose) : view === 'aux' ? ([x, y]) => [x, -y] : VIEWS[view];
  const scene = [...data.faces.flatMap(f => f.v), ...data.lines.flatMap(l => [l.a, l.b]), ...data.points.map(p => p.p)];
  const extent = view === 'space'
    ? [[-14, -14, -12], [124, 100, 98]]
    : [[0, 0, 0], [100, 95, 90]];
  const bounded = view !== 'space' || rule.demo === 'scale' || rule.demo === 'iso';
  const bounds = (bounded ? extent : scene).map(project);
  const limits = i => [Math.min(...bounds.map(p => p[i])), Math.max(...bounds.map(p => p[i]))];
  const scale = view === 'space' && ['iso', 'scale'].includes(rule.demo) ? 1.15 :
    Math.min(1.62, ...[0, 1].map(i => (i ? 123 : 189) / Math.max(1, limits(i)[1] - limits(i)[0])));
  const midst = bounded && view === 'space' ? project([29, 21, 32]) : [0, 1].map(i => limits(i).reduce((a, b) => a + b, 0) / 2);
  const map = p => project(p).map((v, i) => i < 2 ? Number(((v - midst[i]) * scale + (i ? 78 : 113)).toFixed(2)) : v);
  if (data.plane && view === 'top') {
    const path = data.plane.map(v => v.map((p, i) => (i ? 'L' : 'M') + map(p).slice(0, 2).join(' ')).join(' ') + ' Z').join(' ');
    return root(`<path d="${path}" fill-rule="evenodd" class="cut"/>`);
  }
  const painted = data.faces.filter(show).map(f => ({ ...f, p: f.v.map(map) }));
  if (view === 'space') {
    const depth = f => f.p.reduce((v, p) => v + p[2], 0) / f.p.length;
    painted.sort((a, b) => depth(a) - depth(b));
  }
  let svg = painted.map(f => polygon(f.p, f.style)).join('');
  for (const l of data.lines.filter(show)) {
    const a = map(l.a), b = map(l.b);
    svg += stroke(a, b, l.style);
    if (l.style === 'arrow') {
      const angle = Math.atan2(a[1] - b[1], a[0] - b[0]);
      for (const side of [-.45, .45]) svg += stroke(b, [b[0] + 9 * Math.cos(angle + side), b[1] + 9 * Math.sin(angle + side)], 'arrow');
    }
  }
  const suffix = { top: '₁', front: '₂', side: '₃', space: '', aux: '' }[view];
  const stations = new Map();
  const hasExactFold = rule.demo === 'fold' && view === 'space' && Math.abs(pose.el) < .01 && Math.abs(pose.az) < .01;
  for (const p of data.points.filter(show)) {
    if (hasExactFold && p.name === 'B') continue;
    const xy = map(p.p), key = xy.slice(0, 2).join(',');
    const name = p.name && (p.name === 'K' || /^[A-Z]$/.test(p.name) ? p.name + suffix : p.name);
    const resolved = rule.demo === 'ambiguity' && view === 'top' ? '●' : name;
    const pin = ['A', 'C', 'D'].includes(p.name) ? 'pin-' + p.name.toLowerCase() : 'object';
    if (stations.has(key)) stations.get(key).names.push(resolved);
    else stations.set(key, { xy, names: [resolved], style: p.style ?? (rule.demo === 'ambiguity' && view === 'top' ? 'object' : pin) });
  }
  for (const { xy, names, style } of stations.values()) svg += marker(xy, names.filter(Boolean).join('='), style);
  return root(svg);
}

export function experimentViews(data, rule, pose) {
  const usePose = data.eye && !pose.manual ? data.eye : { ...pose, scale: data.eye?.scale };
  const render = (id, title, extra = '') => `<figure class="${extra}" data-rule-view="${id}"><figcaption>${title}</figcaption>${id === 'miter' ? miterSvg(data.miter) : shapeSvg(data, id, usePose, rule)}</figure>`;
  return render('space', 'תלת־ממד') + render('front', 'Π₂ · חזית') + render('top', data.plane ? 'מבט ניצב לחתך' : 'Π₁ · על') +
    render('side', 'Π₃ · צד') + (data.miter ? render('miter', 'פריסה · קו העזר ימינה ולמטה', 'rule-wide') : '') +
    (data.aux ? `<figure class="rule-wide" data-rule-view="aux"><figcaption>מבט עזר ניצב לעקבה · גודל אמיתי</figcaption>${shapeSvg({ faces: [], ...data.aux }, 'aux', usePose, rule)}</figure>` : '');
}
