// Notebook mode: one sheet, built one construction action per click. Shared by homework 6 and lecture 7 (both link here).
import { buildNotebook, SHEET } from '../topics/hw6-notebook.mjs';

const nb = buildNotebook();
const q = new URLSearchParams(location.search);
const st = { path: q.get('path') === 'full' ? 'full' : 'main', i: 0, aux: true, bw: false, zoom: 'fit', key: 0, rot: 0 };
const $ = id => document.getElementById(id);
const list = () => st.path === 'full' ? nb.actions : nb.actions.filter(a => a.req);
const f = v => Math.round(v * 10) / 10;
const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const ROLE = { x: 'rx', y: 'ry', z: 'rz' };

function opSvg(o, active, hl, delay) {
  const cls = `${o.cls ?? ''} ${ROLE[o.role] ?? ''} ${active ? 'now' : 'old'} ${hl.has(o.id) ? 'hl' : ''}`;
  const d = `style="--d:${delay}s"`;
  if (o.t === 'line') return `<line data-id="${o.id}" class="ln ${cls}" pathLength="1" x1="${f(o.a[0])}" y1="${f(o.a[1])}" x2="${f(o.b[0])}" y2="${f(o.b[1])}" ${d}/>`;
  if (o.t === 'arc') {
    const p = a => `${f(o.c[0] + o.r * Math.cos(a))} ${f(o.c[1] + o.r * Math.sin(a))}`;
    return `<path data-id="${o.id}" class="ln arc ${cls}" pathLength="1" d="M ${p(o.a0)} A ${f(o.r)} ${f(o.r)} 0 0 1 ${p(o.a1)}" ${d}/>`;
  }
  if (o.t === 'pt') return `<g data-id="${o.id}" class="pt ${o.cls} ${cls}" ${d}><circle cx="${f(o.p[0])}" cy="${f(o.p[1])}" r="${o.cls === 'pt-small' ? 2.5 : 4.5}"/>` +
    (o.label ? `<text x="${f(o.p[0] + o.dx)}" y="${f(o.p[1] + o.dy)}">${esc(o.label)}</text>` : '') + '</g>';
  if (o.t === 'txt') return `<text class="lab ${cls}" x="${f(o.p[0])}" y="${f(o.p[1])}">${esc(o.text)}</text>`;
  if (o.t === 'hatch') {
    const path = ps => 'M ' + ps.map(p => `${f(p[0])} ${f(p[1])}`).join(' L ') + ' Z';
    return `<path class="hatch ${cls}" fill-rule="evenodd" d="${path(o.outer)} ${path(o.inner)}" ${d}/>`;
  }
  return '';
}

function bbox(ops) {
  const pts = ops.flatMap(o => o.t === 'line' ? [o.a, o.b] : o.t === 'arc' ? [[o.c[0] - o.r, o.c[1] - o.r], [o.c[0] + o.r, o.c[1] + o.r]] : o.p ? [o.p] : []);
  if (!pts.length) return null;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function view(acts, i) {
  const all = [...nb.given, ...acts.flatMap(a => a.ops)], fullB = bbox(all), pad = 40;
  let [x0, y0, x1, y1] = fullB;
  if (st.zoom === 'focus') {
    const b = bbox(acts[i].ops);
    if (b) { const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, w = Math.max(b[2] - b[0] + 260, 460), h = Math.max(b[3] - b[1] + 200, 340);
      [x0, y0, x1, y1] = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]; }
  } else { x0 -= pad; y0 -= pad; x1 += pad; y1 += pad; }
  return `${f(x0)} ${f(y0)} ${f(x1 - x0)} ${f(y1 - y0)}`;
}

const cen = () => { const o = nb.plate.outer; return [o.reduce((s, p) => s + p[0], 0) / o.length, o.reduce((s, p) => s + p[1], 0) / o.length]; };
const rot = (p, a, c) => { const co = Math.cos(a), si = Math.sin(a), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * co - y * si, c[1] + x * si + y * co]; };
// rotation is a view-only aid for the finished section: the stored geometry never changes
function turned(o) {
  if (!st.rot) return o;
  const a = st.rot * Math.PI / 180, c = cen();
  if (o.t === 'hatch') return { ...o, outer: o.outer.map(p => rot(p, a, c)), inner: o.inner.map(p => rot(p, a, c)) };
  if (!/plate/.test(o.cls ?? '')) return o;
  if (o.t === 'line') return { ...o, a: rot(o.a, a, c), b: rot(o.b, a, c) };
  if (o.t === 'pt') return { ...o, p: rot(o.p, a, c) };
  return o;
}
// labels of nearby points are moved to a free spot so they never overlap
const okey = o => o.id ?? `${o.p?.[0]}|${o.p?.[1]}|${o.text}`;
function spread(all) {
  const placed = [], out = new Map(), W = l => 9 * Math.max(1, l.length) + 4, H = 15;
  const tries = [[0, 0], [0, -16], [0, 16], [16, 0], [-16, 0], [16, -16], [-16, -16], [16, 16], [-16, 16], [0, -30], [0, 30], [30, 0], [-30, 0]];
  for (const o0 of all) if ((o0.t === 'pt' && o0.label) || (o0.t === 'txt' && o0.text)) {
    const o = o0.t === 'txt' ? { ...o0, label: o0.text, dx: 0, dy: 0 } : o0;
    for (const [ox, oy] of tries) {
      const x = o.p[0] + o.dx + ox, y = o.p[1] + o.dy + oy, w = W(o.label);
      if (!placed.some(b => Math.abs(b.x - x) < (b.w + w) / 2 + 2 && Math.abs(b.y - y) < H)) { placed.push({ x, y, w }); out.set(okey(o), [o.dx + ox, o.dy + oy]); break; }
    }
    if (!out.has(okey(o))) out.set(okey(o), [o.dx, o.dy]);
  }
  return out;
}
function sheet() {
  const acts = list(), a = acts[st.i], hl = new Set(a.hl);
  let s = `<svg id="nbSvg" class="${st.aux ? '' : 'no-aux'} ${st.bw ? 'bw' : ''}" viewBox="${view(acts, st.i)}" xmlns="http://www.w3.org/2000/svg">` +
    '<defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" class="hatchline"/></pattern></defs>';
  s += '<g class="given">' + nb.given.map(o => opSvg({ ...o }, false, hl, 0).replace('old', 'given-ln')).join('') + '</g>';
  const shown = acts.slice(0, st.i + 1), nudge = spread(shown.flatMap(x => x.ops.map(turned)));
  shown.forEach((x, k) => { s += x.ops.map((o, j) => { const q = turned(o), n = nudge.get(okey(q)); return opSvg(!n ? q : q.t === 'txt' ? { ...q, p: [q.p[0] + n[0], q.p[1] + n[1]] } : { ...q, dx: n[0], dy: n[1] }, k === st.i, hl, j * .55); }).join(''); });
  return s + '</svg>';
}

function modelSvg(a) {
  const yaw = +$('nbYaw').value * Math.PI / 180, pit = 24 * Math.PI / 180, K = 50, hit = new Set(a.model?.hit), miss = new Set(a.model?.miss);
  const pr = ([x, y, z]) => { const X = x * Math.cos(yaw) - y * Math.sin(yaw), Y = x * Math.sin(yaw) + y * Math.cos(yaw); return [f(X * K), f(-(z * Math.cos(pit) + Y * Math.sin(pit)) * K)]; };
  const pts = ps => ps.map(p => pr(p).join(',')).join(' ');
  let s = '<svg viewBox="-120 -150 240 200" xmlns="http://www.w3.org/2000/svg" class="model">';
  s += nb.model.rings.map((r, i) => `<polygon class="ring${i}" points="${pts(r)}"/>`).join('');
  for (const e of nb.model.edges) { const [p, q] = [pr(e.a), pr(e.b)]; s += `<line class="${hit.has(e.id) ? 'mh' : miss.has(e.id) ? 'mm' : 'me'}" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`; }
  return s + '</svg>';
}

function render() {
  const acts = list(), a = acts[st.i], n = acts.length;
  $('nbSheetWrap').innerHTML = sheet();
  $('nbModel').innerHTML = modelSvg(a);
  $('nbModelCap').textContent = a.model?.hit ? 'מודגשות (כתום): הצלעות שהמישור חותך כאן' + (a.model.miss ? ' · בתכלת: לא נחתכות' : '') : a.model?.miss ? 'בתכלת: הצלעות שנבדקות ולא נחתכות' : 'המישור החותך בוורוד';
  $('nbChapter').textContent = a.ch;
  $('nbBadge').textContent = a.req ? `להגשה · סעיף ${a.part}` : 'עזר לימודי · לא להגשה';
  $('nbBadge').className = 'badge ' + (a.req ? 'req' : 'aid');
  $('nbTitle').textContent = a.title;
  $('nbTool').textContent = 'כלי: ' + a.tool;
  $('nbNote').textContent = a.note;
  const L = [['מאיפה מתחילים', 'start'], ['באיזה כיוון', 'dir'], ['עד איפה', 'end'], ['למה כך', 'why'], ['מה הקו שומר', 'keeps'], ['מה מצאנו', 'found'], ['איך אשתמש בזה בתרגיל אחר', 'reuse']];
  $('nbHow').innerHTML = L.map(([t, k]) => `<dt>${t}</dt><dd>${esc(a.how[k])}</dd>`).join('');
  $('nbCount').textContent = `פעולה ${st.i + 1} מתוך ${n}`;
  $('nbBar').style.width = `${(st.i + 1) / n * 100}%`;
  $('nbPrev').disabled = st.i === 0; $('nbNext').disabled = st.i === n - 1;
  const chs = [...new Set(acts.map(x => x.ch))];
  $('nbJump').innerHTML = chs.map(c => `<option value="${esc(c)}" ${c === a.ch ? 'selected' : ''}>${esc(c)}</option>`).join('');
  $('nbPath').value = st.path;
  history.replaceState(null, '', `?path=${st.path}#${st.i + 1}`);
}
const go = d => { st.i = Math.max(0, Math.min(list().length - 1, st.i + d)); render(); };

$('nbNext').onclick = () => go(1);
$('nbPrev').onclick = () => go(-1);
$('nbReplay').onclick = render;
$('nbYaw').oninput = () => $('nbModel').innerHTML = modelSvg(list()[st.i]);
$('nbAux').onchange = e => { st.aux = e.target.checked; render(); };
$('nbBw').onchange = e => { st.bw = e.target.checked; render(); };
$('nbZoom').onchange = e => { st.zoom = e.target.value; render(); };
$('nbJump').onchange = e => { const k = list().findIndex(x => x.ch === e.target.value); if (k >= 0) { st.i = k; render(); } };
$('nbPath').onchange = e => { const cur = list()[st.i]; st.path = e.target.value; const k = list().indexOf(cur); st.i = k >= 0 ? k : Math.min(st.i, list().length - 1); render(); };
$('nbRot').oninput = e => { st.rot = +e.target.value; $('nbRotVal').textContent = st.rot + '°'; render(); };
$('nbRotReset').onclick = () => { st.rot = 0; $('nbRot').value = 0; $('nbRotVal').textContent = '0°'; render(); };
$('nbFull').onclick = () => { st.path = 'main'; st.i = list().length - 1; st.aux = true; $('nbAux').checked = true; render(); };
$('nbClean').onclick = () => { st.path = 'main'; st.i = list().length - 1; st.aux = false; $('nbAux').checked = false; render(); };
addEventListener('keydown', e => {
  if (/INPUT|SELECT/.test(e.target.tagName)) return;
  if (e.key === 'ArrowLeft' || e.key === 'n') go(1); else if (e.key === 'ArrowRight' || e.key === 'p') go(-1);
});
const h = parseInt(location.hash.slice(1), 10);
if (h > 0) st.i = Math.min(h - 1, list().length - 1);
else if (q.get('part') === 'b') st.i = Math.max(0, list().findIndex(x => x.part === 'ב'));
$('nbAux').checked = true;
render();
window.__nb = { st, nb, go };
