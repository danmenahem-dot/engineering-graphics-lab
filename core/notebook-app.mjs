// Notebook mode: one sheet, built one construction action per click. Shared by homework 6 and lecture 7 (both link here).
// Each exercise page names its construction module in <body data-ex>; homework 6 question 1 is the default.
import * as hw6 from '../topics/hw6-notebook.mjs?v=0cfa527637';
import * as aa from '../topics/aa-notebook.mjs?v=0cfa527637';
import * as dd from '../topics/dd-notebook.mjs?v=0cfa527637';
import * as aast from '../topics/aa-stations.mjs?v=0cfa527637';
import * as ddst from '../topics/dd-stations.mjs?v=0cfa527637';
// static imports keep the first render synchronous with module load
const exercise = { hw6, dd, aa, aast, ddst }[document.body.dataset.ex ?? 'hw6'];
// Never fall back to another exercise: a stale cached copy of this file would draw the wrong solid under the right text.
if (!exercise) {
  document.getElementById('nbSheetWrap').textContent = 'התרגיל לא נטען כמו שצריך. רענן את הדף עם Ctrl+F5.';
  throw new Error(`unknown exercise "${document.body.dataset.ex}"`);
}
const { buildNotebook } = exercise;
const nb = buildNotebook();
const q = new URLSearchParams(location.search);
if (q.get('embed') === '1') document.body.classList.add('nb-embedded');
const st = { path: q.get('path') === 'full' ? 'full' : 'main', i: 0, aux: true, bw: false, zoom: 'fit', rot: 0, mode: q.get('mode') === 'practice' ? 'practice' : 'guided', revealed: false, preview: null, clean: false };
const $ = id => document.getElementById(id);
const list = () => st.path === 'full' ? nb.actions : nb.actions.filter(a => a.req);
const display = () => st.preview ?? st.i;
const partOf = () => list()[st.i].part;
const locked = () => st.mode === 'practice' && !st.revealed;
const isAid = o => /^(aux|dim|pt-small)$/.test(o.cls ?? '') || o.t === 'arc';
const f = v => Math.round(v * 10) / 10;
const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const ROLE = { x: 'rx', y: 'ry', z: 'rz' };

function opSvg(o, active, hl, delay) {
  const cls = `${o.cls ?? ''} ${ROLE[o.role] ?? ''} ${active ? 'now' : 'old'} ${hl.has(o.id) ? 'hl' : ''}`;
  const d = `style="--d:${delay}s"`;
  if (o.t === 'line') {
    const draw = active && !['dash', 'sect-dash', 'trace', 'dim', 'axis', 'trace-arrow'].includes(o.cls);
    return `<line data-id="${o.id}" class="ln ${cls} ${draw ? 'draw-line' : ''}" ${draw ? 'pathLength="1"' : ''} ${o.arrow ? 'marker-end="url(#aaArrow)"' : ''} x1="${f(o.a[0])}" y1="${f(o.a[1])}" x2="${f(o.b[0])}" y2="${f(o.b[1])}" ${d}/>`;
  }
  if (o.t === 'arc') {
    const p = a => `${f(o.c[0] + o.r * Math.cos(a))} ${f(o.c[1] + o.r * Math.sin(a))}`;
    return `<path data-id="${o.id}" class="ln arc ${cls}" d="M ${p(o.a0)} A ${f(o.r)} ${f(o.r)} 0 0 1 ${p(o.a1)}" ${d}/>`;
  }
  if (o.t === 'pt') return `<g data-id="${o.id}" class="pt ${o.cls} ${cls}" ${d}><circle cx="${f(o.p[0])}" cy="${f(o.p[1])}" r="${o.cls === 'pt-small' ? 2.5 : 4.5}"/>` +
    (o.label && Math.hypot(o.dx, o.dy) >= 25
      ? `<line class="label-leader" x1="${f(o.p[0])}" y1="${f(o.p[1])}" x2="${f(o.p[0] + o.dx + (o.dx < 0 ? 13 : -2))}" y2="${f(o.p[1] + o.dy - 4)}"/>` : '') +
    (o.label ? `<text x="${f(o.p[0] + o.dx)}" y="${f(o.p[1] + o.dy)}">${esc(o.label)}</text>` : '') + '</g>';
  if (o.t === 'txt') return `<text class="lab ${cls}" x="${f(o.p[0])}" y="${f(o.p[1])}">${esc(o.text)}</text>`;
  if (o.t === 'hatch') {
    const path = ps => 'M ' + ps.map(p => `${f(p[0])} ${f(p[1])}`).join(' L ') + ' Z';
    return `<path data-id="${o.id}" class="hatch ${cls}" fill-rule="evenodd" d="${path(o.outer)}${o.inner.length ? ' ' + path(o.inner) : ''}" ${d}/>`;
  }
  return '';
}

function bbox(ops) {
  const pts = ops.flatMap(o => {
    if (o.t === 'line') return [o.a, o.b];
    if (o.t === 'arc') return Array.from({ length: 9 }, (_, i) => {
      const a = o.a0 + (o.a1 - o.a0) * i / 8;
      return [o.c[0] + o.r * Math.cos(a), o.c[1] + o.r * Math.sin(a)];
    });
    if (o.t === 'hatch') return o.outer;
    return o.p ? [o.p] : [];
  });
  if (!pts.length) return null;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function view(acts, i) {
  const cap = acts[i].part === 'א' ? acts.findIndex(a => a.kind === 'finish-a') :
    acts[i].part === 'ב' ? acts.findIndex(a => a.kind === 'finish-b') : acts.length - 1;
  const shape = [...nb.given, ...acts.slice(0, cap + 1).flatMap(a => a.ops.map(turned))];
  const frame = bbox(st.aux && !st.clean ? shape : shape.filter(o => !isAid(o)));
  const a = acts[i];
  const hk = new Set(a.hl);
  const include = shape.filter(o => hk.has(o.id));
  if (a.instrument) include.push({ t: 'line', a: a.instrument.a, b: a.instrument.b });
  const focus = st.zoom === 'focus' && !locked() && st.preview === null ? bbox([...a.ops, ...include]) : null;
  let [x0, y0, x1, y1] = focus ?? frame;
  const px = focus ? Math.max(35, (260 - (x1 - x0)) / 2) : 30;
  const py = focus ? Math.max(35, (235 - (y1 - y0)) / 2) : 31;
  return `${f(x0 - px)} ${f(y0 - py)} ${f(x1 - x0 + 2 * px)} ${f(y1 - y0 + 2 * py)}`;
}

const cen = () => { const o = nb.plate.outer; return [o.reduce((s, p) => s + p[0], 0) / o.length, o.reduce((s, p) => s + p[1], 0) / o.length]; };
const rot = (p, a, c) => { const co = Math.cos(a), si = Math.sin(a), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * co - y * si, c[1] + x * si + y * co]; };
// rotation is a view-only aid for the finished section: the stored geometry never changes
function turned(o) {
  if (!st.rot || list()[display()].kind !== 'finish-b' || (st.aux && !st.clean)) return o;
  const a = st.rot * Math.PI / 180, c = cen();
  if (o.t === 'hatch') return { ...o, outer: o.outer.map(p => rot(p, a, c)), inner: o.inner.map(p => rot(p, a, c)) };
  if (!/plate/.test(o.cls ?? '')) return o;
  if (o.t === 'line') return { ...o, a: rot(o.a, a, c), b: rot(o.b, a, c) };
  if (o.t === 'pt') return { ...o, p: rot(o.p, a, c) };
  return o;
}
// labels of nearby points are moved to a free spot so they never overlap
const okey = o => o.id ?? o;
function spread(ops) {
  const placed = [], out = new Map();
  const markers = ops.filter(o => o.t === 'pt').map(o => o.p);
  const alternatives = [[0, 0], [0, -18], [0, 18], [20, 0], [-22, 0], [20, -18], [-22, -18],
    [20, 18], [-22, 18], [0, -32], [0, 33], [39, 0], [-39, 0]];
  for (const o of ops) {
    const label = o.label ?? o.text;
    if (!label) continue;
    const [dx, dy] = [o.dx ?? 0, o.dy ?? 0];
    const width = Array.from(label).reduce((n, c) => n + ('₁₂₃₄₅₆₇₈'.includes(c) ? 6 : 9), 2);
    const box = (x, y) => ({ x, y: y - 13, w: width, h: 15 });
    const crosses = (a, b) => a.x < b.x + b.w + 2 && a.x + a.w + 2 > b.x &&
      a.y < b.y + b.h + 2 && a.y + a.h + 2 > b.y;
    const offset = alternatives.find(([ox, oy]) => {
      const rect = box(o.p[0] + dx + ox, o.p[1] + dy + oy);
      return !placed.some(b => crosses(rect, b)) &&
        !markers.some(([x, y]) => crosses(rect, { x: x - 3, y: y - 3, w: 6, h: 6 }));
    }) ?? alternatives[0];
    const x = dx + offset[0], y = dy + offset[1];
    placed.push(box(o.p[0] + x, o.p[1] + y));
    out.set(okey(o), o.t === 'txt' ? { ...o, p: [o.p[0] + x, o.p[1] + y] } : { ...o, dx: x, dy: y });
  }
  return out;
}

function compass({ a, b, id }) {
  const [x, y] = a, [u, v] = b;
  const midpoint = [(x + u) / 2, (y + v) / 2];
  const length = Math.hypot(u - x, v - y);
  if (length === 0) return '';
  const stem = Math.min(length * .42, 29);
  const pivot = [midpoint[0] + (v - y) / length * stem, midpoint[1] - (u - x) / length * stem];
  const tag = `d${String(id).replace(/\d/g, n => '₀₁₂₃₄₅₆₇₈₉'[n])}`;
  return `<g class="compass now" aria-label="מחוגה d${id}"><polyline points="${x},${y} ${pivot.join(',')} ${u},${v}"/><circle cx="${pivot[0]}" cy="${pivot[1]}" r="3.1"/><text class="lab measure-label" x="${f(pivot[0] + 7)}" y="${f(pivot[1] - 6)}">${tag}</text></g>`;
}

function sheet() {
  const acts = list(), i = display(), a = acts[i], end = locked() ? i : i + 1;
  const clean = st.clean || !st.aux;
  const live = st.preview === null && !locked() && !st.clean;
  const hl = new Set(live ? a.hl : []);
  let s = `<svg id="nbSvg" class="${clean ? 'no-aux' : ''} ${st.bw ? 'bw' : ''}" viewBox="${view(acts, i)}" xmlns="http://www.w3.org/2000/svg">` +
    '<defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M 0 0 V 7" class="hatchline"/></pattern><marker id="aaArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path class="arrow-tip" d="M0 0L8 4L0 8Z"/></marker></defs>';
  const given = nb.given.map(o => ({ o, active: false }));
  const built = acts.slice(0, end).flatMap((x, k) => x.ops.map(o => ({ o: turned(o), active: live && k === i })));
  const all = [...given, ...built].filter(({ o }) => !clean || !isAid(o));
  const nudge = spread(all.map(({ o }) => o));
  const layer = ({ o }) => o.t === 'hatch' ? 0 : isAid(o) ? 1 : o.t === 'line' ? 2 : 3;
  all.sort((a, b) => layer(a) - layer(b));
  s += all.map(({ o, active }) => opSvg(nudge.get(okey(o)) ?? o, active, hl, 0)).join('');
  if (live && a.instrument && !clean) s += compass(a.instrument);
  if (live && a.square && !clean) {
    const { at, tangent, normal } = a.square;
    const corner = (x, y) => at.map((v, i) => f(v + tangent[i] * x + normal[i] * y)).join(',');
    s += `<polyline class="right-angle" points="${corner(0,9)} ${corner(9,9)} ${corner(9,0)}"/>`;
  }
  return s + '</svg>';
}

function modelSvg(a) {
  const yaw = +$('nbYaw').value * Math.PI / 180, pit = 24 * Math.PI / 180, K = 50, hit = new Set(a.model?.hit), miss = new Set(a.model?.miss);
  const pr = ([x, y, z]) => { const X = x * Math.cos(yaw) - y * Math.sin(yaw), Y = x * Math.sin(yaw) + y * Math.cos(yaw); return [f(X * K), f(-(z * Math.cos(pit) + Y * Math.sin(pit)) * K)]; };
  const pts = ps => ps.map(p => pr(p).join(',')).join(' ');
  let s = '<svg viewBox="-120 -150 240 200" xmlns="http://www.w3.org/2000/svg" class="model">';
  if (nb.model.plane) s += `<polygon class="cutplane" points="${pts(nb.model.plane)}"/>`;
  s += nb.model.rings.map((r, i) => `<polygon class="ring${i}" points="${pts(r)}"/>`).join('');
  for (const e of nb.model.edges) { const [p, q] = [pr(e.a), pr(e.b)]; s += `<line class="${hit.has(e.id) ? 'mh' : miss.has(e.id) ? 'mm' : 'me'}" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`; }
  if (a.model?.point) {
    const p = pr(Object.values(nb.points[a.model.point]).slice(-3));
    s += `<circle class="mp" cx="${p[0]}" cy="${p[1]}" r="4"/><text x="${p[0] + 6}" y="${p[1] - 6}">${a.model.point}</text>`;
  }
  return s + '</svg>';
}

const info = nb.meta?.info ?? {
  א: ['חזית Π₂, מבט על Π₁ ועקבת החיתוך A–A.', 'לשרטט את קו החיתוך בשני המבטים הנתונים.', 'בסיום נראה קטע בחזית ושתי לולאות במבט העל.'],
  ב: ['A–A ושמונה נקודות החיתוך שבנינו בסעיף א׳.', 'לשרטט את חתך A–A בגודלו האמיתי.', 'בסיום נראה טרפז שווה־שוקיים ובתוכו חלל מלבני.'],
  עזר: ['החזית ומבט העל.', 'לבדוק את הגוף והחתך במבט צד Π₃.', 'בסיום נראה גם את הנקודות במבט צד.']
};
const finish = part => {
  if (part === 'עזר') return list().length - 1;
  return list().findIndex(a => a.kind === (part === 'ב' ? 'finish-b' : 'finish-a'));
};
function render() {
  const acts = list(), a = acts[display()], n = acts.length;
  const pending = locked();
  const practice = st.mode === 'practice';
  const preview = st.preview !== null;
  const [given, goal, target] = info[partOf()];
  $('nbGiven').textContent = given;
  $('nbGoal').textContent = goal;
  $('nbTarget').hidden = practice;
  $('nbTarget').textContent = practice ? '' : target;
  $('nbPartA').setAttribute('aria-pressed', partOf() === 'א');
  $('nbPartB').setAttribute('aria-pressed', partOf() === 'ב');
  $('nbPreview').hidden = $('nbPartClean').hidden = practice;
  $('nbPreview').textContent = preview ? 'חזור לפעולה' : 'הצג את תוצאת הסעיף';
  $('nbSheetWrap').innerHTML = sheet();
  $('nbModelBox').hidden = pending || preview;
  $('nbModel').innerHTML = pending ? '' : modelSvg(a);
  $('nbModelCap').textContent = a.model?.point ? `הנקודה ${a.model.point} על מישור החיתוך` :
    a.model?.hit ? 'בכתום: הצלעות שהמישור חותך' : a.model?.miss ? 'בתכלת: הצלעות שנבדקות' : 'מישור החיתוך בוורוד';
  $('nbChapter').textContent = a.ch;
  $('nbBadge').textContent = a.req ? `להגשה · סעיף ${a.part}` : 'עזר לימודי · לא להגשה';
  $('nbBadge').className = 'badge ' + (a.req ? 'req' : 'aid');
  $('nbTitle').textContent = pending ? 'מה הפעולה הבאה?' : a.title;
  $('nbTool').textContent = pending ? '' : 'כלי · ' + a.tool;
  $('nbProgress').textContent = preview ? 'גיליון להשוואה' : statusFor(acts, display(), pending);
  $('nbCourse').hidden = partOf() !== 'ב' || pending;
  $('nbNote').textContent = pending ? 'שרטט את הפעולה במחברת. כשסיימת, בדוק אותה בגיליון לפני המעבר לפעולה הבאה.' : a.note;
  const L = [['מה מחפשים', 'found'], ['מאיפה מתחילים', 'start'], ['באיזה כיוון', 'dir'], ['עד איפה', 'end'], ['מה מעבירים', 'keeps'], ['למה כך', 'why'], ['איך השרטוט ייראה ואיך חוזרים על הפעולה', 'reuse']];
  $('nbHowTitle').textContent = pending ? 'בדיקה לפני השרטוט' : 'לפני שמשרטטים';
  $('nbHow').innerHTML = pending ? `<dt>הפעולה</dt><dd>${esc(promptFor(a))}</dd>` :
    L.map(([t, k]) => `<dt>${t}</dt><dd>${esc(a.how[k])}</dd>`).join('');
  $('nbCount').textContent = `פעולה ${display() + 1} מתוך ${n}`;
  $('nbBar').style.width = `${(display() + 1) / n * 100}%`;
  $('nbPrev').disabled = preview || st.i === 0;
  $('nbNext').hidden = pending;
  $('nbNext').disabled = preview || pending || st.i === n - 1;
  $('nbReplay').disabled = pending || preview;
  $('nbCheck').hidden = !pending;
  const chs = [...new Set(acts.map(x => x.ch))];
  $('nbJump').innerHTML = chs.map(c => `<option value="${esc(c)}" ${c === acts[st.i].ch ? 'selected' : ''}>${esc(c)}</option>`).join('');
  $('nbJump').disabled = practice;
  $('nbFull').hidden = $('nbClean').hidden = practice;
  $('nbMode').value = st.mode;
  $('nbPath').value = st.path;
  $('nbAux').checked = st.aux;
  history.replaceState(null, '', `?path=${st.path}${q.get('embed') === '1' ? '&embed=1' : ''}${partOf() === 'ב' ? '&part=b' : ''}${practice ? '&mode=practice' : ''}#${st.i + 1}`);
}

function statusFor(acts, i, pending) {
  const completed = acts.slice(0, i + (pending ? 0 : 1));
  const phase = acts[i].ph;
  const done = completed.flatMap(a => a.ops.map(o => o.id ?? ''));
  if (nb.meta?.status) return nb.meta.status(done, acts[i].part, completed.some(a => a.kind === (acts[i].part === 'ב' ? 'finish-b' : 'finish-a')));
  const n = prefix => done.filter(id => id.startsWith(prefix)).length;
  if (phase > 9) return 'עזר לבדיקת הגובה והעומק במבט הצד.';
  if (phase <= 6) {
    const points = n('t-'), joins = n('c1-');
    if (completed.some(a => a.kind === 'finish-a')) return 'סעיף א׳ הושלם. בכפתור הבא עוברים לסעיף ב׳ באותו גיליון.';
    return `חזית: ${n('f-')} מתוך 4 מפגשים · על: ${points} מתוך 8 נקודות${points === 8 ? ' · ' + joins + ' מקטעי חיתוך' : ''}`;
  }
  const count = n('a4-');
  if (completed.some(a => a.kind === 'finish-b')) return 'סעיפים א׳ וב׳ הושלמו על אותו גיליון.';
  return `סעיף א׳ הושלם · ב־Π₄ סומנו ${count} מתוך 8 נקודות${count === 8 ? ' · ' + n('pl-') + ' מתוך 8 קצוות' : ''}`;
}
function promptFor(a) {
  if (a.kind === 'scan') return `בדוק את ${a.title.split(':')[0]}. האם העקבה פוגשת את הקטע בשרטוט, ואיפה?`;
  const mark = a.ops.find(o => o.id?.startsWith('a4-'));
  if (mark) return `סמן את ${mark.label}. איזה שני סימונים קובעים את מקומה?`;
  if (a.kind === 'top') return `מצא את ${a.ops[0].label}. איזה קצה במבט העל מתאר את הצלע שזיהית בחזית?`;
  if (a.instrument) return a.ops.some(o => o.t === 'arc') ?
    `העבר את הפתיחה לנקודה ${a.instrument.id}. היכן תעמיד את חוד המחוגה?` :
    `בחר את פתיחת המחוגה לנקודה ${a.instrument.id}. מאיזה ציר מודדים?`;
  return `${a.title}. ${a.kind?.startsWith('finish') ? 'בדוק את השרטוט מול מה שהתבקשת למצוא.' : 'היכן מתחילים ואיזה נתון קובע את המקום?'}`;
}
const at = i => { st.i = i; st.revealed = false; st.preview = null; st.clean = false; render(); };
const go = d => {
  if (st.preview !== null || (d > 0 && locked())) return;
  const i = Math.max(0, Math.min(list().length - 1, st.i + d));
  if (i !== st.i) at(i);
};
const jumpPart = part => at(list().findIndex(a => a.part === part));
$('nbPartA').onclick = () => jumpPart('א');
$('nbPartB').onclick = () => jumpPart('ב');
$('nbNext').onclick = () => go(1);
$('nbPrev').onclick = () => go(-1);
$('nbCheck').onclick = () => { st.revealed = true; render(); };
$('nbReplay').onclick = () => {
  for (const anim of $('nbSvg').getAnimations({ subtree: true })) {
    anim.currentTime = 0;
    anim.play();
  }
};
$('nbYaw').oninput = () => $('nbModel').innerHTML = modelSvg(list()[display()]);
$('nbAux').onchange = e => { st.aux = e.target.checked; if (st.aux) st.clean = false; render(); };
$('nbBw').onchange = e => { st.bw = e.target.checked; render(); };
$('nbZoom').onchange = e => { st.zoom = e.target.value; render(); };
$('nbJump').onchange = e => { const k = list().findIndex(x => x.ch === e.target.value); if (k >= 0) at(k); };
$('nbPath').onchange = e => { const cur = list()[st.i]; st.path = e.target.value; const k = list().indexOf(cur); at(k >= 0 ? k : 0); };
$('nbMode').onchange = e => { const part = partOf(); st.mode = e.target.value; jumpPart(part); };
$('nbRot').oninput = e => { st.rot = +e.target.value; $('nbRotVal').textContent = st.rot + '°'; render(); };
$('nbRotReset').onclick = () => { st.rot = 0; $('nbRot').value = 0; $('nbRotVal').textContent = '0°'; render(); };
function compare(clean) {
  if (st.mode === 'practice') return;
  if (st.preview !== null && st.clean === clean) { st.preview = null; st.clean = false; }
  else { st.preview = finish(partOf()); st.clean = clean; }
  render();
}
$('nbPreview').onclick = () => compare(false);
$('nbPartClean').onclick = () => compare(true);
function showWhole(clean) {
  if (st.mode === 'practice') return;
  st.aux = !clean;
  st.path = 'main';
  at(finish('ב'));
  st.clean = clean;
  render();
}
$('nbFull').onclick = () => showWhole(false);
$('nbClean').onclick = () => showWhole(true);
addEventListener('keydown', e => {
  if (/INPUT|SELECT/.test(e.target.tagName)) return;
  if (e.key === 'ArrowLeft' || e.key === 'n') go(1); else if (e.key === 'ArrowRight' || e.key === 'p') go(-1);
});
const h = parseInt(location.hash.slice(1), 10);
if (h > 0 && st.mode !== 'practice') st.i = Math.min(h - 1, list().length - 1);
else if (q.get('part') === 'b') st.i = Math.max(0, list().findIndex(x => x.part === 'ב'));
$('nbAux').checked = true;
if (nb.meta?.course) $('nbCourse').textContent = nb.meta.course;
if (nb.actions.every(a => a.req)) $('nbPath').closest('label').hidden = true;
if (st.mode === 'guided' && ['full','clean'].includes(q.get('view'))) {
  st.bw = q.get('view') === 'clean';
  $('nbBw').checked = st.bw;
  showWhole(st.bw);
} else render();
window.__nb = { st, nb, go };
