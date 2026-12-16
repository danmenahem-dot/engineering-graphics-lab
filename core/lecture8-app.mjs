// Lecture 8 (sections): the interactive figures of lecture8.html. Plain SVG, no dependencies.
import { buildNotebook } from '../topics/aa-notebook.mjs?v=0cfa527637';

const DOM = typeof document !== 'undefined'; // capRects is also imported by the node tests
const $ = id => document.getElementById(id);
const n1 = v => Math.round(v * 10) / 10;
const poly = (ps, attrs) => `<polygon points="${ps.map(p => p.map(n1).join(',')).join(' ')}" ${attrs}/>`;
const line = (a, b, cls) => `<line x1="${n1(a[0])}" y1="${n1(a[1])}" x2="${n1(b[0])}" y2="${n1(b[1])}" class="${cls}"/>`;
const text = (s, x, y, cls = 't') => `<text x="${n1(x)}" y="${n1(y)}" class="${cls}">${s}</text>`;
const rect = (x, y, w, h, attrs) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${attrs}/>`;
const svg = (vb, body, label) => `<svg viewBox="${vb}" role="img" aria-label="${label}">${body}</svg>`;
const HATCH = 'fill="url(#h45)"';

// ---------- chapter tabs
if (DOM) {
const tabs = [...document.querySelectorAll('.ch-nav a')], chapters = [...document.querySelectorAll('.chapter-page')];
function openChapter() {
  const id = chapters.some(c => c.id === location.hash.slice(1)) ? location.hash.slice(1) : 'a';
  chapters.forEach(c => c.hidden = c.id !== id);
  tabs.forEach(t => t.setAttribute('aria-current', t.hash === '#' + id));
  scrollTo(0, 0);
}
addEventListener('hashchange', openChapter);
openChapter();
}

// ---------- predict-before-reveal questions: <div class="ask"><button data-ok>..</button><button data-why="..">
for (const q of DOM ? document.querySelectorAll('.ask') : []) {
  const out = document.createElement('p'); out.className = 'ask-out'; out.setAttribute('aria-live', 'polite'); q.append(out);
  q.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    q.querySelectorAll('button').forEach(x => x.classList.remove('right', 'wrong'));
    const ok = 'ok' in b.dataset;
    b.classList.add(ok ? 'right' : 'wrong');
    out.textContent = b.dataset.why;
    if (ok && q.dataset.reveal) $(q.dataset.reveal).hidden = false;
  });
}

// ---------- chapter A: the same part, with hidden lines and cut open
if (DOM) {
  const O = [[40, 40], [360, 40], [360, 220], [40, 220]];
  // internal profile: counterbore, narrow bore, undercut chamber, exit bore
  const cav = [[95, 40], [95, 90], [160, 90], [160, 140], [120, 140], [120, 190], [180, 190], [180, 220], [220, 220], [220, 190], [280, 190], [280, 140], [240, 140], [240, 90], [305, 90], [305, 40]];
  const dashed = cav.slice(1).map((p, i) => line(cav[i], p, 'hid')).join('');
  const closed = poly(O, 'class="edge"');
  const normal = closed + dashed + line([200, 20], [200, 240], 'axis');
  const cut = `<path d="M40 40H95V90H160V140H120V190H180V220H40Z M305 40H360V220H220V190H280V140H240V90H305Z" ${HATCH} class="edge"/>` +
    line([95, 40], [305, 40], 'edge') + line([180, 220], [220, 220], 'edge') +
    [90, 140, 190].map((y, i) => line([[95, 305], [120, 280], [120, 280]][i][0] === 95 ? [95, y] : [120, y], [[95, 305], [120, 280], [120, 280]][i][0] === 95 ? [305, y] : [280, y], 'edge')).join('') +
    line([200, 20], [200, 240], 'axis');
  $('figA').innerHTML = svg('0 0 400 260', `<g id="aNormal">${normal}</g><g id="aCut">${cut}</g>`, 'חלק עם חלל פנימי מדורג, פעם עם קווים נסתרים ופעם בחתך');
  const set = on => { $('aNormal').style.display = on ? 'none' : ''; $('aCut').style.display = on ? '' : 'none'; $('aLabel').textContent = on ? 'מבט חתוך' : 'מבט רגיל, עם קווים נסתרים'; };
  $('aToggle').onchange = e => set(e.target.checked);
  set(false);
}

// ---------- chapter B: the laws, each tied to its place in the drawing of slide 12
if (DOM) {
  const front = `<g data-law="plane">${rect(40, 70, 190, 150, 'class="edge" fill="transparent"')}</g>` +
    [[[72, 70], [72, 133]], [[72, 133], [198, 133]], [[198, 133], [198, 70]], [[106, 133], [106, 220]], [[164, 133], [164, 220]]].map(([a, b]) => line(a, b, 'hid')).join('') +
    `<g data-law="line">${line([135, 38], [135, 252], 'cutline')}</g>` +
    `<g data-law="arrows">${line([75, 38], [133, 38], 'arrow')}${line([75, 252], [133, 252], 'arrow')}</g>` +
    `<g data-law="letters">${text('A', 58, 44, 't big')}${text('A', 58, 258, 't big')}${text('SECTION A–A', 395, 258, 't')}</g>`;
  const sec = `<g data-law="hatch"><path d="M300 70H332V133H366V220H300Z M490 70H458V133H424V220H490Z" ${HATCH}/></g>` +
    `<g data-law="bounds"><path d="M300 70H332V133H366V220H300Z M490 70H458V133H424V220H490Z" class="edge" fill="none"/>${line([332, 70], [458, 70], 'edge')}${line([366, 220], [424, 220], 'edge')}</g>` +
    `<g data-law="nohidden">${line([332, 133], [458, 133], 'edge')}${rect(368, 140, 54, 72, 'fill="transparent"')}</g>` +
    line([395, 50], [395, 236], 'axis') +
    `<g data-law="link">${line([230, 70], [300, 70], 'aux z')}${line([230, 133], [300, 133], 'aux z')}${line([230, 220], [300, 220], 'aux z')}</g>`;
  $('figB').innerHTML = svg('20 10 500 270', front + sec, 'שרטוט חתך ישר לפי שקופית 12');
  const show = key => {
    document.querySelectorAll('#figB [data-law]').forEach(g => g.classList.toggle('on', g.dataset.law === key));
    document.querySelectorAll('.law').forEach(d => { if (d.dataset.law === key) d.open = true; });
  };
  document.querySelectorAll('.law').forEach(d => d.addEventListener('toggle', () => { if (d.open) show(d.dataset.law); }));

  // error detection
  const errs = {
    hidden: 'נכון. אין קווים נסתרים בחתך. פתחנו את הגוף כדי לראות, אז מה שנשאר מוסתר לא מוסיף מידע.',
    void: 'נכון. זה הקדח, כלומר אוויר. הסכין לא פגשה שם חומר, ולכן אין מה לקווקו.',
    floor: 'נכון. בין הקווקוו לחלל חייב להיות קו גוף. בלי הקו הזה אי אפשר לדעת איפה נגמר החומר.',
    letter: 'נכון. למבט החתוך אין שם. מי שמקבל את הגיליון לא יודע לאיזה קו חתך הוא שייך.',
  };
  const body = `<path d="M60 60H115V130H160V230H60Z" ${HATCH} class="edge"/><path d="M340 230H240V130H285" fill="none" class="edge"/><path d="M340 230H240V130H285V60H340Z" ${HATCH}/>` + line([340, 60], [340, 230], 'edge') + line([285, 60], [340, 60], 'edge') +
    line([115, 60], [285, 60], 'edge') + line([115, 130], [285, 130], 'edge') + line([160, 230], [240, 230], 'edge') + rect(161, 131, 78, 98, HATCH) + line([160, 130], [160, 230], 'edge') +
    line([88, 175], [132, 175], 'hid') +
    `<circle data-err="hidden" cx="110" cy="175" r="30"/><circle data-err="void" cx="200" cy="185" r="34"/><circle data-err="floor" cx="287" cy="95" r="28"/><circle data-err="letter" cx="200" cy="270" r="30"/>`;
  $('figErr').innerHTML = svg('30 30 340 280', body, 'חתך עם ארבע טעויות');
  const found = new Set();
  $('figErr').addEventListener('click', e => {
    const k = e.target.dataset?.err; if (!k) return;
    found.add(k); e.target.classList.add('found');
    $('errOut').textContent = `${errs[k]}  (${found.size} מתוך 4)`;
  });
}

// ---------- chapter C: the body of slides 7–11 in 3D, synchronized with its section drawing
const L = 120, W = 60, HH = 40, A = 22, D = 16, R = 9;
function bodyFaces() {
  const F = [], q = (v, reg) => F.push({ v, reg });
  const grid = (o, u, v, nu, nv, reg) => { // parallelogram split into cells, normal = u × v
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const p = (a, b) => o.map((c, k) => c + u[k] * a / nu + v[k] * b / nv);
      q([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], reg);
    }
  };
  const x0 = -L / 2, x1 = L / 2, y0 = -W / 2, y1 = W / 2;
  grid([x0, y0, 0], [L, 0, 0], [0, 0, HH], 10, 4, 'out');            // front
  grid([x1, y1, 0], [-L, 0, 0], [0, 0, HH], 10, 4, 'out');           // back
  grid([x0, y1, 0], [0, -W, 0], [0, 0, HH], 6, 4, 'out');            // left
  grid([x1, y0, 0], [0, W, 0], [0, 0, HH], 6, 4, 'out');             // right
  const frame = (z, up, reg) => {
    const g = (ax, ay, w, h, nx, ny) => up ? grid([ax, ay, z], [w, 0, 0], [0, h, 0], nx, ny, reg) : grid([ax, ay, z], [0, h, 0], [w, 0, 0], ny, nx, reg);
    g(x0, y0, L, y1 - A, 10, 1); g(x0, A, L, y1 - A, 10, 1); g(x0, -A, x1 - A, 2 * A, 3, 3); g(A, -A, x1 - A, 2 * A, 3, 3);
  };
  frame(HH, true, 'out'); frame(0, false, 'out');
  const N = 32, c = i => [R * Math.cos(2 * Math.PI * i / N), R * Math.sin(2 * Math.PI * i / N)];
  const sq = i => { const t = 2 * Math.PI * i / N, m = A / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))); return [m * Math.cos(t), m * Math.sin(t)]; };
  for (let i = 0; i < N; i++) {
    const [a, b, s, t] = [c(i), c(i + 1), sq(i), sq(i + 1)];
    q([[...a, HH - D], [...s, HH - D], [...t, HH - D], [...b, HH - D]], 'floor');
    q([[...a, 0], [...b, 0], [...t, 0], [...s, 0]], 'out');
    q([[...a, 0], [...a, HH - D], [...b, HH - D], [...b, 0]], 'bore');
  }
  grid([-A, -A, HH - D], [0, 0, D], [2 * A, 0, 0], 2, 4, 'pocket');   // pocket walls, normals inward
  grid([-A, A, HH - D], [2 * A, 0, 0], [0, 0, D], 4, 2, 'pocket');
  grid([-A, -A, HH - D], [0, 2 * A, 0], [0, 0, D], 4, 2, 'pocket');
  grid([A, -A, HH - D], [0, 0, D], [0, 2 * A, 0], 2, 4, 'pocket');
  return F;
}
function clipY(v, c, keepBack) {
  const out = [], inside = p => keepBack ? p[1] >= c - 1e-9 : p[1] <= c + 1e-9;
  v.forEach((p, i) => {
    const r = v[(i + 1) % v.length];
    if (inside(p)) out.push(p);
    if (inside(p) !== inside(r)) { const t = (c - p[1]) / (r[1] - p[1]); out.push(p.map((x, k) => x + t * (r[k] - x))); }
  });
  return out.length > 2 ? out : null;
}
// material and voids on the plane y = c, as rectangles [x0, x1, z0, z1, region]
export function capRects(c) {
  const inP = Math.abs(c) < A, s = Math.abs(c) < R ? Math.sqrt(R * R - c * c) : 0, out = [];
  if (!inP) return [[-L / 2, L / 2, 0, HH, 'mat']];
  out.push([-L / 2, -A, 0, HH, 'mat'], [A, L / 2, 0, HH, 'mat'], [-A, A, HH - D, HH, 'voidPocket']);
  if (s) out.push([-A, -s, 0, HH - D, 'mat'], [s, A, 0, HH - D, 'mat'], [-s, s, 0, HH - D, 'voidBore']);
  else out.push([-A, A, 0, HH - D, 'mat']);
  return out;
}
const REG = {
  mat: 'חומר שנחתך. כאן הסכין עברה בתוך מתכת, ולכן זה השטח שמקבל קווקוו ב־45°.',
  voidPocket: 'המגרעת. זה אוויר. המישור עובר כאן, אבל לא חותך כלום, ולכן אין קווקוו.',
  voidBore: 'הקדח. גם הוא אוויר, לכל הגובה מרצפת המגרעת עד למטה. נשאר לבן.',
  pocket: 'דופן של המגרעת. בחתך היא נותנת את הקו האנכי שבין הקווקוו לחלל.',
  floor: 'רצפת המגרעת, המדרגה שבין המגרעת לקדח. בחתך היא נראית כקו אופקי.',
  bore: 'דופן הקדח. בחתך דרך הציר היא נותנת שני קווים אנכיים, במרחק של הקוטר זה מזה.',
  out: 'פאה חיצונית של הגוף. בחתך היא נותנת את קו המתאר.',
};
const LINES = { pocket: c => [[[-A, HH], [-A, HH - D]], [[A, HH], [A, HH - D]]], floor: () => [[[-A, HH - D], [A, HH - D]]],
  bore: c => { const s = Math.abs(c) < R ? Math.sqrt(R * R - c * c) : R; return [[[-s, 0], [-s, HH - D]], [[s, 0], [s, HH - D]]]; } };
if (DOM) {
  const faces = bodyFaces();
  const st = { yaw: -38, pitch: 24, c: 0, sep: 0, t: 0, sel: null };
  const COL = { out: [96, 125, 160], pocket: [134, 112, 182], floor: [185, 146, 74], bore: [76, 154, 148], mat: [224, 108, 140] };
  const draw3 = () => {
    const e = st.t * st.t * (3 - 2 * st.t);
    const yaw = st.yaw * (1 - e) * Math.PI / 180, pit = st.pitch * (1 - e) * Math.PI / 180;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
    // camera space: X right, Y away from the viewer, Z up
    const cam = ([x, y, z]) => { const X = x * cy - y * sy, Y0 = x * sy + y * cy, Z0 = z - HH / 2; return [X, Y0 * cp - Z0 * sp, Z0 * cp + Y0 * sp]; };
    const items = [];
    const add = (v3, reg, dy, alpha = 1, cls = '') => {
      const v = v3.map(p => cam([p[0], p[1] + dy, p[2]]));
      const [a, b, d] = [v[0], v[1], v[2]], u = b.map((x, k) => x - a[k]), w = d.map((x, k) => x - a[k]);
      let nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0];
      const l = Math.hypot(nx, ny, nz); if (l < 1e-9 || ny / l > -0.001) return;
      const shade = .55 + .45 * Math.max(0, (-ny * .8 + nz * .5 - nx * .3) / l);
      const col = (COL[reg] ?? COL.out).map(x => Math.round(x * shade));
      items.push({ z: v.reduce((s, p) => s + p[1], 0) / v.length, html: poly(v.map(p => [p[0], -p[2]]), `data-reg="${reg}" class="f ${cls}" fill="rgb(${col})" fill-opacity="${alpha}" stroke="rgb(${col})" stroke-opacity="${alpha}"`) });
    };
    const showFront = st.sep < 98, fa = (1 - e) * (st.sep < 80 ? 1 : (98 - st.sep) / 18);
    const push = -st.sep;
    for (const back of showFront ? [true, false] : [true]) {
      const dy = back ? 0 : push, al = back ? 1 : fa;
      if (al <= .02) continue;
      for (const f of faces) { const v = clipY(f.v, st.c, back); if (v) add(v, f.reg, dy, al); }
      for (const [x0, x1, z0, z1, reg] of capRects(st.c)) {
        if (reg !== 'mat') continue;
        const nx = Math.ceil((x1 - x0) / 14), nz = 3;
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
          const xa = x0 + (x1 - x0) * i / nx, xb = x0 + (x1 - x0) * (i + 1) / nx, za = z0 + (z1 - z0) * j / nz, zb = z0 + (z1 - z0) * (j + 1) / nz;
          const v = [[xa, st.c, za], [xb, st.c, za], [xb, st.c, zb], [xa, st.c, zb]];
          add(back ? v : v.reverse(), 'mat', dy, al, $('cMat').checked ? 'cutface' : '');
        }
      }
    }
    items.sort((a, b) => b.z - a.z);
    let s = items.map(i => i.html).join('');
    const P2 = p => { const [X, , Z] = cam(p); return [X, -Z]; };
    if ($('cVoid').checked) for (const [x0, x1, z0, z1, reg] of capRects(st.c)) if (reg !== 'mat')
      s += poly([[x0, st.c, z0], [x1, st.c, z0], [x1, st.c, z1], [x0, st.c, z1]].map(P2), `data-reg="${reg}" class="voidface"`);
    if ($('cPlane').checked && e < .95) s += poly([[-L / 2 - 16, st.c, -14], [L / 2 + 16, st.c, -14], [L / 2 + 16, st.c, HH + 20], [-L / 2 - 16, st.c, HH + 20]].map(P2), 'class="plane"');
    if (e > .97) s += line(P2([0, st.c, -10]), P2([0, st.c, HH + 10]), 'axis');
    $('figC').innerHTML = `<svg viewBox="-112 -92 224 176" role="img" aria-label="מודל תלת־ממדי של גוף עם מגרעת וקדח, חתוך במישור">${s}</svg>`;
    paint();
  };
  const draw2 = () => {
    const Y = z => HH - z; let s = '';
    for (const [x0, x1, z0, z1, reg] of capRects(st.c)) s += rect(x0, Y(z1), x1 - x0, z1 - z0, `data-reg="${reg}" class="r2 ${reg}" ${reg === 'mat' ? HATCH : 'fill="transparent"'}`);
    const L2 = (a, b, reg) => line([a[0], Y(a[1])], [b[0], Y(b[1])], 'edge') + line([a[0], Y(a[1])], [b[0], Y(b[1])], 'hitline').replace('<line', `<line data-reg="${reg}"`);
    s += rect(-L / 2, 0, L, HH, 'class="edge" fill="none"');
    if (Math.abs(st.c) < A) for (const [k, f] of Object.entries(LINES)) for (const [a, b] of f(st.c)) s += L2(a, b, k);
    else { // plane behind nothing: the pocket is hidden inside solid material, so nothing is drawn
      s += text(st.c > 0 ? '' : '', 0, 0);
    }
    $('figC2').innerHTML = `<svg viewBox="-72 -18 144 82" role="img" aria-label="שרטוט החתך התואם למודל">${s}${text('A–A', 0, 58, 't small')}</svg>`;
    paint();
  };
  const paint = () => {
    document.querySelectorAll('#c [data-reg]').forEach(el => el.classList.toggle('sel', el.dataset.reg === st.sel));
    $('cSay').textContent = st.sel ? REG[st.sel] : 'גע בפאה במודל או באזור בשרטוט, ותראה את בן הזוג שלו בצד השני.';
  };
  const both = () => { draw3(); draw2(); };
  const bind = (id, key) => $(id).oninput = e => { st[key] = +e.target.value; both(); };
  bind('cPos', 'c'); bind('cSep', 'sep'); bind('cMorph', 't');
  ['cPlane', 'cMat', 'cVoid'].forEach(id => $(id).onchange = draw3);
  const setView = (yaw, pitch, t = 0, sep = st.sep) => { Object.assign(st, { yaw, pitch, t, sep }); $('cMorph').value = t; $('cSep').value = sep; both(); };
  $('cLook').onclick = () => setView(0, 0, 0, 120);
  $('cHome').onclick = () => setView(-38, 24, 0, 0);
  $('cTop').onclick = () => setView(0, 90, 0, 120);
  let drag = null;
  $('figC').addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, moved: false, reg: e.target.dataset?.reg }; $('figC').setPointerCapture(e.pointerId); });
  $('figC').addEventListener('pointermove', e => {
    if (!drag) return;
    if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 3 && !drag.moved) return;
    drag.moved = true;
    st.yaw += (e.clientX - drag.x) * .5; st.pitch = Math.max(-89, Math.min(90, st.pitch + (e.clientY - drag.y) * .4));
    drag.x = e.clientX; drag.y = e.clientY; draw3();
  });
  $('figC').addEventListener('pointerup', () => { if (drag && !drag.moved && drag.reg) { st.sel = drag.reg; paint(); } drag = null; });
  $('figC2').addEventListener('click', e => { const r = e.target.dataset?.reg; if (r) { st.sel = r; paint(); } });
  document.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { st.sel = b.dataset.pick; paint(); });
  both();
  window.__l8c = st;
}

// ---------- chapter D: building the straight section by hand, step by step
if (DOM) {
  const fx = 30, fy = 40, s = 1.5, sx = 270, ty = 165; // front at (fx, fy), section to the right, top view below
  const X = x => fx + (x + L / 2) * s, Z = z => fy + (HH - z) * s, XS = x => X(x) + sx, Yt = y => ty + (W / 2 - y) * s;
  const ln2 = (a, b, c) => line(a, b, c);
  const front = rect(fx, fy, L * s, HH * s, 'class="edge" fill="none"') +
    [[-A, HH, -A, HH - D], [-A, HH - D, A, HH - D], [A, HH - D, A, HH], [-R, HH - D, -R, 0], [R, HH - D, R, 0]].map(([a, b, c, d]) => ln2([X(a), Z(b)], [X(c), Z(d)], 'hid')).join('') +
    ln2([X(0), Z(HH + 8)], [X(0), Z(-8)], 'axis') + text('היטל פנים', X(0), 22);
  const top = rect(fx, Yt(W / 2), L * s, W * s, 'class="edge" fill="none"') + rect(X(-A), Yt(A), 2 * A * s, 2 * A * s, 'class="edge" fill="none"') +
    `<circle cx="${X(0)}" cy="${Yt(0)}" r="${R * s}" class="edge" fill="none"/>` + ln2([X(0), Yt(W / 2 + 8)], [X(0), Yt(-W / 2 - 8)], 'axis') + text('היטל על', X(0), Yt(-W / 2) + 32);
  const cutline = ln2([X(-L / 2) - 24, Yt(0)], [X(L / 2) + 24, Yt(0)], 'cutline') +
    line([X(-L / 2) - 18, Yt(0) + 30], [X(-L / 2) - 18, Yt(0) + 3], 'arrow') + line([X(L / 2) + 18, Yt(0) + 30], [X(L / 2) + 18, Yt(0) + 3], 'arrow') +
    text('A', X(-L / 2) - 18, Yt(0) + 48, 't big') + text('A', X(L / 2) + 18, Yt(0) + 48, 't big');
  const hz = z => ln2([X(L / 2), Z(z)], [XS(L / 2), Z(z)], 'aux z');
  const vx = x => ln2([X(x), Yt(0)], [X(x), Z(HH)], 'aux x');
  const S = (a, b, c, d) => ln2([XS(a), Z(b)], [XS(c), Z(d)], 'edge');
  const mat = `<path d="M${XS(-L / 2)} ${Z(HH)}H${XS(-A)}V${Z(HH - D)}H${XS(-R)}V${Z(0)}H${XS(-L / 2)}Z M${XS(L / 2)} ${Z(HH)}H${XS(A)}V${Z(HH - D)}H${XS(R)}V${Z(0)}H${XS(L / 2)}Z" ${HATCH}/>`;
  const steps = [
    { q: 'מה נתון לנו?', svg: front + top, t: 'שני מבטים של אותו גוף מהשקופיות: תיבה, מגרעת ריבועית מלמעלה, וקדח עגול שממשיך מרצפת המגרעת עד למטה. בחזית כל הפנים מקווקו. תסתכל רגע על המלבן המקווקו ונסה לראות בו מגרעת.', h: 'התאם כל קו מקווקו בחזית לצורה במבט העל.' },
    { q: 'איפה כדאי לחתוך?', svg: cutline, t: 'אם החתך יעבור ליד הקדח, נפספס אותו. אם יעבור בצידו, נראה מלבן צר שמשקר לגבי הקוטר. רק מישור שעובר דרך הציר מראה את הקדח ברוחבו המלא. לכן קו החתך מתלכד עם הציר במבט העל, החצים אומרים לאן מסתכלים, והאות A נותנת לו שם.', h: 'איזה מישור יראה לך את הקוטר האמיתי של הקדח?' },
    { q: 'מאיפה באים הגבהים?', svg: hz(HH) + hz(HH - D) + hz(0), t: 'את המבט החתוך נבנה לצד החזית, כדי שהגבהים יגיעו בחינם. שלושה קווים ירוקים: הפאה העליונה, רצפת המגרעת, התחתית. לא מודדים אותם מחדש, מעבירים אותם.', h: 'כמה גבהים שונים יש בגוף הזה?' },
    { q: 'מאיפה באים הרוחבים?', svg: [-L / 2, -A, -R, R, A, L / 2].map(vx).join(''), t: 'ששת הרוחבים יושבים על קו החתך במבט העל: שני קצות הגוף, שתי דפנות המגרעת, שני קצות הקוטר של הקדח. מעלים מהם קווים כתומים אל החזית, ואת אותם מרחקים מסמנים בסרגל או במחוגה במבט החתוך. שים לב שאני לוקח אותם איפה שקו החתך פוגש קווים, ולא משום מקום אחר.', h: 'עבור על קו A–A משמאל לימין. כמה קווים של מבט העל הוא חוצה?' },
    { q: 'קו המתאר', svg: rect(XS(-L / 2), Z(HH), L * s, HH * s, 'class="edge" fill="none"'), t: 'מתחילים מהחוץ פנימה. התיבה החיצונית קודם. כשהמסגרת במקום, כל פרט פנימי יודע בתוך מה הוא יושב.', h: 'מה הדבר הראשון שבטוח יופיע בחתך?' },
    { q: 'גבולות המגרעת', svg: S(-A, HH, -A, HH - D) + S(A, HH, A, HH - D) + S(-A, HH - D, A, HH - D), t: 'שתי דפנות מהגובה העליון עד גובה הרצפה, והרצפה עצמה ביניהן. מה שהיה מקווקו בחזית הופך עכשיו לקו רציף, כי פתחנו את הגוף ורואים אותו.', h: 'איזה מהקווים המקווקווים בחזית יהפוך לרציף, ועד איפה?' },
    { q: 'גבולות הקדח', svg: S(-R, HH - D, -R, 0) + S(R, HH - D, R, 0) + ln2([XS(0), Z(HH + 8)], [XS(0), Z(-8)], 'axis'), t: 'שני קווים אנכיים מרצפת המגרעת עד התחתית, במרחק של הקוטר, וציר בקו־נקודה באמצע. איפה מתחיל הקדח? ברצפה, לא בפאה העליונה. זו טעות נפוצה.', h: 'באיזה גובה מתחיל הקדח?' },
    { q: 'מה מקווקווים?', svg: mat, t: 'עכשיו יש על הדף כמה שטחים סגורים. על כל אחד שאלה אחת: אם הייתי נוגע כאן באצבע, הייתי מרגיש מתכת או אוויר? מתכת מקבלת קווקוו ב־45°. המגרעת והקדח נשארים לבנים.', h: 'סמן בראש את השטחים שהם חומר. כמה יש?' },
    { q: 'שם ובדיקה', svg: text('חתך A–A', XS(0), Z(0) + 34, 't big'), t: 'רושמים את שם החתך, ועוברים על רשימת בדיקה קצרה: אין קו מקווקו בחתך, כל קווקוו מוקף בקו גוף, החלל לבן, יש אותיות וחצים. ושים לב למבט העל: הוא נשאר שלם. החיתוך היה דמיוני, בשביל מבט אחד.', h: 'מה היית בודק לפני הגשה?' },
  ];
  let i = 0;
  const render = () => {
    const st = steps[i], mode = $('dMode').value;
    $('figD').innerHTML = svg('0 0 500 290', steps.slice(0, mode === 'self' ? i : i + 1).map(x => x.svg).join(''), 'בניית חתך ישר צעד אחר צעד');
    $('dQ').textContent = `צעד ${i + 1} מתוך ${steps.length} · ${st.q}`;
    $('dT').textContent = mode === 'full' ? st.t : mode === 'hint' ? st.h : 'עשה את הצעד במחברת. כשסיימת, לחץ ״הראה לי״.';
    $('dShow').hidden = mode === 'full';
    $('dPrev').disabled = i === 0; $('dNext').disabled = i === steps.length - 1;
  };
  $('dShow').onclick = () => { $('figD').innerHTML = svg('0 0 500 290', steps.slice(0, i + 1).map(x => x.svg).join(''), 'בניית חתך ישר צעד אחר צעד'); $('dT').textContent = steps[i].t; };
  $('dPrev').onclick = () => { i--; render(); };
  $('dNext').onclick = () => { i++; render(); };
  $('dMode').onchange = render;
  render();

  // completion problem: a new body, choose which closed areas get hatched
  const cells = [ // [path, isMaterial]
    ['M60 50H130V120H100V210H60Z', 1], ['M130 50H270V120H130Z', 0], ['M270 50H340V210H300V120H270Z', 1], ['M100 120H175V160H100Z', 0],
    ['M175 120H225V160H175Z', 0], ['M225 120H300V160H225Z', 0], ['M100 160H175V210H100Z', 1], ['M175 160H225V210H175Z', 0], ['M225 160H300V210H225Z', 1],
  ];
  $('figComp').innerHTML = svg('40 30 320 200', `<g class="ghost"><path d="M60 50H340V210H60Z M130 50V120H100V160H175V210 M270 50V120H300V160H225V210" fill="none" class="edge"/></g>` +
    [['M60 50H130V120H100V210H60Z M100 160H175V210H100Z', 1], ['M270 50H340V210H300V120H270Z M225 160H300V210H225Z', 1], ['M130 50H270V120H300V160H225V210H175V160H100V120H130Z', 0]]
      .map(([d, m]) => `<path d="${d}" class="cell" data-mat="${m}"/>`).join(''), 'השלם את הקווקוו');
  const cellEls = [...document.querySelectorAll('#figComp .cell')];
  cellEls.forEach(c => c.addEventListener('click', () => { c.classList.toggle('hatched'); c.classList.remove('bad'); $('compOut').textContent = ''; }));
  $('compCheck').onclick = () => {
    let bad = 0;
    for (const c of cellEls) { const ok = c.classList.contains('hatched') === (c.dataset.mat === '1'); c.classList.toggle('bad', !ok); bad += !ok; }
    $('compOut').textContent = bad ? 'עוד לא. באזורים המסומנים באדום שאל שוב: מתכת או אוויר? החלל כאן הוא צורה אחת רצופה, גם אם היא מתרחבת באמצע.' : 'בדיוק. שני גושי חומר, וחלל אחד רצוף ביניהם: פתח למעלה, תא רחב באמצע, יציאה צרה למטה.';
  };
}

// ---------- chapter E: one pyramid, three different questions
if (DOM) {
  const b = 40, h = 110, k = .55, z0 = 48; // square pyramid on its diagonal-free base; plane z = z0 + k·x
  const corners = [[-b, -b], [b, -b], [b, b], [-b, b]];
  const P = corners.map(([x, y]) => { const t = z0 / (h - k * -x); return [x * (1 - t), y * (1 - t), h * t]; });
  const fx = 110, fz = 150, ty = 240;
  const F = ([x, , z]) => [fx + x, fz - z], T = ([x, y]) => [fx + x, ty + y];
  const base3 = corners.map(c => [...c, 0]), apex = [0, 0, h];
  const given = [...base3.flatMap((p, i) => [line(T(p), T(base3[(i + 1) % 4]), 'edge'), line(T(p), T(apex), 'edge'), line(F(p), F(apex), 'edge')]), line(F([-b, 0, 0]), F([b, 0, 0]), 'edge')].join('');
  const tr = [F([-b - 25, 0, z0 + k * (-b - 25)]), F([b + 25, 0, z0 + k * (b + 25)])];
  const cos = 1 / Math.hypot(1, k);
  const true2 = P.map(([x, y]) => [360 + x / cos, 130 + y]);
  const views = {
    line: given + line(...tr, 'cutline') + poly(P.map(T), 'class="sect"') + line(F(P[0]), F(P[1]), 'sect') + text('קו החיתוך: על הגוף, בשני המבטים הנתונים', 330, 270),
    true: given + line(...tr, 'cutline') + poly(P.map(T), 'class="sect faint"') + poly(true2, `class="edge" ${HATCH}`) + text('צורת החתך בגודל אמיתי, על Π₄', 360, 220) + text('ארוכה יותר ממבט העל, ובאותם עומקים', 360, 245, 't small'),
    rest: line(...tr, 'cutline') + [...P.flatMap((p, i) => [line(F(p), F(base3[i]), 'edge'), line(T(p), T(base3[i]), 'edge'), line(T(base3[i]), T(base3[(i + 1) % 4]), 'edge')]), line(F([-b, 0, 0]), F([b, 0, 0]), 'edge'), line(F(P[0]), F(P[1]), 'edge')].join('') + poly(P.map(T), `class="edge" ${HATCH}`) + text('החלק שנותר אחרי שהרמנו את הראש', 340, 270) + text('עם קווקוו על פאת החתך, ועם המקצועות שמתחתיה', 340, 295, 't small'),
  };
  const show = key => {
    $('figE').innerHTML = svg('0 20 540 290', views[key], 'פירמידה חתוכה במישור משופע');
    document.querySelectorAll('[data-e]').forEach(x => x.setAttribute('aria-pressed', x.dataset.e === key));
  };
  document.querySelectorAll('[data-e]').forEach(x => x.onclick = () => show(x.dataset.e));
  show('line');
}

// ---------- chapter F: mental cutting — pick the true section before building it
if (DOM) {
  const nb = buildNotebook();
  const P = nb.P, ids = Object.keys(P).map(Number);
  const cos = 1 / Math.hypot(1, (P[12].z - P[1].z) / (P[12].x - P[1].x));
  const at = n => [P[n].x / cos, P[n].y];
  const shapes = {
    right: ids, noFront: ids.filter(n => ![7, 8, 17, 18].includes(n)), split: null, box: [1, 2, 5, 10, 15, 20, 23, 24],
  };
  const fig = (rings, label) => svg('-72 -58 116 116', rings.map(r => poly(r.map(at), `class="edge thin" ${HATCH}`)).join(''), label);
  const opts = [
    ['noFront', fig([shapes.noFront], 'אפשרות א'), 'קרוב מאוד, אבל חסרות שתי השיניים למעלה ולמטה. המישור עובר גם דרך צלעות החיזוק הקדמית והאחורית. בחזית רואים את זה: העקבה חוצה את המלבן הצר שבאמצע.'],
    ['split', fig([[1, 2, 23, 24], [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]], 'אפשרות ב'), 'כאן הבסיס והגדם נפרדים לשני איים. כמעט: בין הבסיס לגדם המישור באמת עובר באוויר, חוץ ממקום אחד, צלע החיזוק השמאלית, שמחברת ביניהם ברצועה צרה.'],
    ['right', fig([shapes.right], 'אפשרות ג'), 'זה. פס של בסיס, רצועה צרה דרך צלע החיזוק השמאלית, טרפז של הגדם, ושלוש שיניים של שלוש צלעות. 24 קודקודים. עכשיו לך לבנות אותו ותוכיח שצדקת.'],
    ['box', fig([shapes.box], 'אפשרות ד'), 'זה מה שהיית מקבל בלי צלעות החיזוק ועם חומר במקום שבו יש אוויר. כשיש פרטים היקפיים, עבור עליהם אחד־אחד ושאל אם המישור מגיע אליהם.'],
  ];
  $('figF').innerHTML = opts.map(([k, f], i) => `<button type="button" class="shape" data-k="${k}">${f}<span>${'אבגד'[i]}׳</span></button>`).join('');
  $('figF').addEventListener('click', e => {
    const b = e.target.closest('.shape'); if (!b) return;
    document.querySelectorAll('.shape').forEach(x => x.classList.remove('right', 'wrong'));
    b.classList.add(b.dataset.k === 'right' ? 'right' : 'wrong');
    $('fOut').textContent = opts.find(o => o[0] === b.dataset.k)[2];
  });
}

// ---------- chapter G: the general rule of plate replacement
if (DOM) {
  const rules = {
    front: ['בחזית Π₂', 'Π₂', 'Π₁', 'x₂₄, מקביל לעקבה בחזית', 'עומק', 'y', 'ממבט העל, מ־x₁₂', 'A–A, שקופית 15'],
    top: ['במבט העל Π₁', 'Π₁', 'Π₂', 'x₁₄, מקביל לעקבה במבט העל', 'גובה', 'z', 'מהחזית, מ־x₁₂', 'D–D, שקופית 16'],
  };
  const show = k => {
    const [where, keep, swap, axis, what, ax, from, ex] = rules[k];
    $('gOut').innerHTML = `<li>העקבה היא קו <b>${where}</b>, לכן המישור ניצב ל־${keep}.</li><li>נשאר <b>${keep}</b>. מתחלף <b>${swap}</b>.</li><li>הציר החדש: <b>${axis}</b>.</li><li>מה נשמר: המרחק מ־${keep}, כלומר <b class="c${ax}">${what}</b>.</li><li>מאיפה מודדים: <b>${from}</b>.</li><li>התרגיל אצלנו: ${ex}.</li>`;
    document.querySelectorAll('[data-g]').forEach(x => x.setAttribute('aria-pressed', x.dataset.g === k));
  };
  document.querySelectorAll('[data-g]').forEach(x => x.onclick = () => show(x.dataset.g));
  show('front');
}
