// Textbook-style point labels for every drawing in the lab. Works on the rendered SVG, so the drawing code stays as it is:
// Arial without halo, real subscripts, stacked coincident names, collision-free placement with thin leaders,
// size / visibility controls, and click-to-highlight of the same point in all views. Geometry is never touched.
const NS = 'http://www.w3.org/2000/svg';
const POINT = 'g.pt, g[data-point], g:has(> circle + text.fold-point)';
const SIZED = { '#nbSvg .pt text, #nbSvg text.lab': 14, 'text.fold-point, .fold-point': 15, 'text.ptl': 17, 'text.kl': 17, 'text.axl': 16 };
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const FONT = 'Arial, Roboto, "Helvetica Neue", sans-serif';

const css = document.createElement('style');
css.textContent = `
svg text, svg text.fold-point, #nbSvg .pt text, #nbSvg text.lab, svg .fold-point {
  font-family: ${FONT} !important; font-weight: 400 !important; stroke: none !important; paint-order: normal !important;
  text-shadow: none !important; filter: none !important; text-rendering: geometricPrecision; }
.labels3d span { font-family: ${FONT} !important; font-weight: 400 !important; text-shadow: none !important; }
${Object.entries(SIZED).map(([s, px]) => `${s} { font-size: calc(${px}px * var(--lbl-u, 1) * var(--lbl-size, 1)) !important; }`).join('\n')}
.lbl-leader { stroke: currentColor; opacity: .55; stroke-width: .7; vector-effect: non-scaling-stroke; pointer-events: none; }
svg .label-leader { display: none; }
:is(${POINT}) { cursor: pointer; color: #9cb4cb; }
:is(${POINT}) :is(circle, text) { pointer-events: all !important; }
#nbSvg.bw :is(${POINT}) { color: #5e6973; }
#nbSvg .pt.old:not(.hl) > :is(text, .lbl-leader) { opacity: var(--lbl-old, 1); }
#nbSvg:has(.now) { --lbl-old: .42; }
#nbSvg .pt:is(.now, .hl) > text { fill: var(--active) !important; }
svg.lbl-focus :is(${POINT}):not(.lbl-on) > :is(text, .lbl-leader) { opacity: .18 !important; }
svg.lbl-focus .lbl-on { color: #ff9f43; }
svg.lbl-focus .lbl-on > text { fill: #ff9f43 !important; opacity: 1 !important; }
svg.lbl-focus .lbl-on > circle { stroke: #ff9f43 !important; stroke-width: 2.5px !important; vector-effect: non-scaling-stroke; }
svg.lbl-focus .lbl-on > .lbl-leader { opacity: 1; }
body.lbl-off :is(${POINT}) > :is(text, .lbl-leader), body.lbl-off svg .fold-point { display: none !important; }
#lblTools { position: fixed; left: 10px; bottom: 10px; z-index: 50; direction: rtl; display: flex; align-items: center; gap: 6px;
  flex-direction: column; align-items: stretch; background: #131a23ee; color: #e8edf3; border: 1px solid #34445a; border-radius: 10px; padding: 5px 8px; font: 13px ${FONT}; }
#lblTools > button { border: 0; background: none; color: #8ec5ff; }
#lblTools [hidden] { display: none !important; }
#lblTools .row { display: flex; align-items: center; gap: 6px; margin-top: 7px; }
#lblTools button { font: inherit; color: inherit; background: #1b2430; border: 1px solid #34445a; border-radius: 6px; min-width: 32px; min-height: 28px; cursor: pointer; }
#lblTools output { min-width: 42px; text-align: center; }
#lblTools small { display: block; color: #9fb0c3; margin-top: 6px; max-width: 210px; }
@media print { #lblTools { display: none; } }`;
document.head.append(css);

// "4=5=20₂" -> ["4₂","5₂","20₂"]
export function splitNames(label) {
  const parts = label.trim().split('='), last = parts.at(-1).match(/[₀-₉]+$/)?.[0] ?? '';
  return parts.map(p => (/[₀-₉]+$/.test(p) ? p : p + last));
}
export const baseName = name => name.replace(/[₀-₉]+$/, '');

function typeset(text) {
  const raw = text.textContent;
  const point = text.parentElement?.matches?.(POINT) || text.classList.contains('fold-point');
  if (point && !text.children.length) { text.dataset.names = splitNames(raw).map(baseName).join(' '); }
  if (!/[₀-₉]/.test(raw) || text.children.length || text.closest('.rule-views')) return;
  let lines = [raw];
  if (point && raw.includes('=')) {
    const names = splitNames(raw);
    lines = [];
    for (let i = 0; i < names.length; i += 2) lines.push((i ? '=' : '') + names.slice(i, i + 2).join('='));
  }
  text.textContent = '';
  let down = 0;
  lines.forEach((line, row) => {
    for (const [k, run] of line.split(/([₀-₉]+)/).entries()) {
      if (!run) continue;
      const span = document.createElementNS(NS, 'tspan'), sub = k % 2 === 1;
      span.textContent = sub ? [...run].map(c => SUB.indexOf(c)).join('') : run;
      let dy = (sub ? .25 : 0) - down;
      down = sub ? .25 : 0;
      if (row && k === 0) { dy += 1.15; span.setAttribute('x', text.getAttribute('x') ?? 0); }
      if (sub) span.style.fontSize = '72%';
      if (dy) span.setAttribute('dy', `${sub ? dy / .72 : dy}em`);
      span.style.baselineShift = 'baseline';
      text.append(span);
    }
  });
}

const overlap = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
function crosses(box, [x1, y1, x2, y2]) { // does the segment pass through the box (Liang–Barsky)
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[x1 - x2, x1 - box.l], [x2 - x1, box.r - x1], [y1 - y2, y1 - box.t], [y2 - y1, box.b - y1]]) {
    if (!p) { if (q < 0) return false; continue; }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
    if (t0 > t1) return false;
  }
  return true;
}
const rectOf = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
const shown = e => e.checkVisibility?.({ opacityProperty: true }) ?? true;

function place(svg) {
  const frame = rectOf(svg);
  if (!frame.w) return;
  svg.querySelectorAll('.lbl-leader').forEach(e => e.remove());
  const labels = [], dots = [];
  for (const g of svg.querySelectorAll(POINT)) {
    const c = g.querySelector('circle'), t = g.querySelector('text');
    if (!c || !shown(c)) continue;
    dots.push(rectOf(c));
    if (t && t.textContent && shown(t)) labels.push({ g, c, t });
  }
  if (!labels.length) return;
  const segs = [], heavy = [];
  for (const e of svg.querySelectorAll('line, polygon, polyline')) {
    if (e.closest('defs, marker, .label-leader') || e.classList.contains('label-leader') || !shown(e)) continue;
    const m = e.getScreenCTM(); if (!m) continue;
    const P = (x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
    const out = /\b(aux|dim|guide|arc)\b/.test(e.getAttribute('class') ?? '') ? segs : heavy;
    if (e.tagName === 'line') out.push([...P(e.x1.baseVal.value, e.y1.baseVal.value), ...P(e.x2.baseVal.value, e.y2.baseVal.value)]);
    else { const ps = [...e.points].map(p => P(p.x, p.y)); if (e.tagName === 'polygon' && ps.length) ps.push(ps[0]);
      for (let i = 1; i < ps.length; i++) out.push([...ps[i - 1], ...ps[i]]); }
  }
  const taken = [...svg.querySelectorAll('text')].filter(t => shown(t) && t.textContent && !labels.some(l => l.t === t)).map(rectOf);
  for (const { g, c, t } of labels) {
    const d = rectOf(c), cx = (d.l + d.r) / 2, cy = (d.t + d.b) / 2, now = rectOf(t), w = now.w, h = now.h;
    let best = null;
    for (const gap of [5, 13, 26, 44, 68]) {
      for (let k = 0; k < 16; k++) {
        const a = -Math.PI / 4 + k * Math.PI / 8, ux = Math.cos(a), uy = Math.sin(a);
        const x = cx + ux * (gap + w / 2), y = cy + uy * (gap + h / 2);
        const box = { l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 };
        const core = { l: box.l + 1, r: box.r - 1, t: box.t + h * .18, b: box.b - h * .18 };
        let cost = gap * .9 + k * .05;
        for (const o of taken) if (overlap(box, o)) cost += 400 + overlap(box, o);
        for (const o of dots) if (overlap(box, o)) cost += 300;
        for (const s of heavy) if (crosses(core, s)) cost += 90;
        for (const s of segs) if (crosses(core, s)) cost += 28;
        cost += (w * h - overlap(box, frame)) * 2;
        if (!best || cost < best.cost) best = { cost, box, gap, x, y };
      }
      if (best.cost < gap + 30) break;
    }
    taken.push(best.box);
    const m = t.getScreenCTM(), dx = (best.box.l - now.l) / m.a, dy = (best.box.t - now.t) / m.d;
    const x = (parseFloat(t.getAttribute('x')) || 0) + dx;
    t.setAttribute('x', x); t.setAttribute('y', (parseFloat(t.getAttribute('y')) || 0) + dy);
    t.querySelectorAll('tspan[x]').forEach(s => s.setAttribute('x', x));
    if (best.gap > 18) {
      const px = Math.min(Math.max(cx, best.box.l), best.box.r), py = Math.min(Math.max(cy, best.box.t + 2), best.box.b - 2);
      const len = Math.hypot(px - cx, py - cy), r = d.w / 2 / len, inv = g.getScreenCTM().inverse();
      const A = new DOMPoint(cx + (px - cx) * r, cy + (py - cy) * r).matrixTransform(inv), B = new DOMPoint(px, py).matrixTransform(inv);
      const line = document.createElementNS(NS, 'line');
      for (const [k2, v] of [['x1', A.x], ['y1', A.y], ['x2', B.x], ['y2', B.y], ['class', 'lbl-leader']]) line.setAttribute(k2, v);
      g.insertBefore(line, t);
    }
  }
}

let size = +localStorage.getItem('lab-label-size') || 1, focused = null;
const observer = new MutationObserver(schedule);
let timer = 0;
function schedule() { clearTimeout(timer); timer = setTimeout(run, 90); }
function run() {
  document.documentElement.style.setProperty('--lbl-size', size);
  for (const svg of document.querySelectorAll('svg')) {
    if (!svg.querySelector('text') || svg.closest('#lblTools')) continue;
    // keep the notebook labels the same size on screen whatever the sheet is fitted or zoomed to
    if (svg.id === 'nbSvg') {
      const vb = svg.viewBox.baseVal, r = svg.getBoundingClientRect();
      if (r.width) svg.style.setProperty('--lbl-u', Math.min(1.35, Math.max(vb.width / r.width, vb.height / r.height))); // capped: on a tiny sheet, screen-size labels would bury the drawing
    }
    svg.querySelectorAll('text').forEach(typeset);
    place(svg);
    applyFocus(svg);
  }
  observer.takeRecords();
}
function applyFocus(svg) {
  const points = [...svg.querySelectorAll(POINT)];
  let any = false;
  for (const g of points) {
    const names = g.querySelector('text')?.dataset.names?.split(' ') ?? [];
    const on = !!focused && names.some(n => focused.has(n));
    g.classList.toggle('lbl-on', on); any ||= on;
  }
  svg.classList.toggle('lbl-focus', any);
}
document.addEventListener('click', e => {
  if (e.target.closest?.('#lblTools')) return;
  const g = e.target.closest?.(POINT), names = g?.querySelector('text')?.dataset.names;
  if (!names && !focused) return;
  const next = names ? new Set(names.split(' ')) : null;
  focused = next && focused && [...next].join() === [...focused].join() ? null : next;
  document.querySelectorAll('svg').forEach(applyFocus);
  observer.takeRecords();
}, true);

const tools = document.createElement('div');
tools.id = 'lblTools';
tools.innerHTML = `<button type="button" aria-expanded="false">Aa · סימונים</button><div hidden>
  <div class="row"><button type="button" data-d="-0.1" aria-label="הקטן כיתובים">א−</button><output></output><button type="button" data-d="0.1" aria-label="הגדל כיתובים">א+</button></div>
  <label class="row"><input type="checkbox" checked> הצג סימוני נקודות</label>
  <small>לחיצה על נקודה מדגישה אותה בכל המבטים. לחיצה נוספת מבטלת.</small></div>`;
const out = tools.querySelector('output'), show = tools.querySelector('input');
const paint = () => { out.value = Math.round(size * 100) + '%'; document.body.classList.toggle('lbl-off', !show.checked); schedule(); };
tools.addEventListener('click', e => {
  if (e.target.matches('[aria-expanded]')) { const open = tools.lastElementChild.hidden; tools.lastElementChild.hidden = !open; e.target.setAttribute('aria-expanded', open); }
  const d = +e.target.dataset?.d;
  if (!d) return;
  size = Math.min(2, Math.max(.7, Math.round((size + d) * 10) / 10));
  localStorage.setItem('lab-label-size', size); paint();
});
show.checked = localStorage.getItem('lab-label-points') !== 'off';
show.onchange = () => { localStorage.setItem('lab-label-points', show.checked ? 'on' : 'off'); paint(); };
document.body.append(tools);
paint();
observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['viewBox', 'hidden', 'open'] });
addEventListener('resize', schedule);
addEventListener('hashchange', schedule);
