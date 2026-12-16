// Figures for stations.html. All coordinates come from the notebook solution, nothing is drawn by eye.
import { buildNotebook, NUM, ORDER, front, along, section } from '../topics/aa-stations.mjs?v=0cfa527637';
import { buildNotebook as buildDD } from '../topics/dd-stations.mjs?v=0cfa527637';

const nb = buildNotebook(), ddBook = buildDD();
const $ = id => document.getElementById(id);
const f = v => Math.round(v * 10) / 10;
const line = (a, b, cls) => `<line class="${cls}" x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"/>`;
const dot = (p, cls, r = 7) => `<circle class="${cls}" cx="${f(p[0])}" cy="${f(p[1])}" r="${r}"/>`;
const text = (s, p, cls = '') => `<text class="${cls}" x="${f(p[0])}" y="${f(p[1])}">${s}</text>`;
const poly = (ps, cls) => `<polygon class="${cls}" points="${ps.map(p => p.map(f).join(',')).join(' ')}"/>`;
const mm = v => f(v / nb.K);
const given = nb.given.filter(o => o.t === 'line' && o.cls === 'solid');
const body = (prefix, move = p => p) => given.filter(o => o.id.startsWith(prefix)).map(o => line(move(o.a), move(o.b), 'body')).join('');

// ---- predict questions
for (const q of document.querySelectorAll('.ask')) {
  const out = q.querySelector('output'), buttons = [...q.querySelectorAll('button')];
  buttons.forEach((b, i) => b.onclick = () => {
    const ok = i === +q.dataset.ok;
    buttons.forEach(x => x.classList.remove('ok', 'no'));
    b.classList.add(ok ? 'ok' : 'no');
    out.textContent = ok ? out.dataset.why : 'עוד לא. תסתכל שוב ונסה תשובה אחרת.';
  });
}
function play(input, render) {
  let raf = 0;
  return () => {
    cancelAnimationFrame(raf);
    const t0 = performance.now(), ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 3200;
    const tick = now => { input.value = Math.min(1, (now - t0) / ms) * 1000; render(); if (input.value < 1000) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  };
}
function picker(host, list, current, onPick) {
  host.innerHTML = list.map(s => `<button type="button" data-s="${s}">תחנה ${NUM[s]}</button>`).join('');
  const paint = s => { for (const b of host.children) b.setAttribute('aria-pressed', b.dataset.s === s); };
  host.onclick = e => { const s = e.target.dataset.s; if (s) { paint(s); onPick(s); } };
  paint(current);
}

// stage for the two station figures: front view on the left, horizontal axis on the right
const SC = .95, shift = p => [(p[0] + 215) * SC, (p[1] + 262) * SC];
const home = s => shift(front(s)), origin = home('a');
const target = [500, 250], angle = Math.atan2(home('g')[1] - origin[1], home('g')[0] - origin[0]);
const rest = s => [target[0] + along(s) * SC, target[1]];

// ---- 2. rotation
{
  let pick = 'd';
  const input = $('rotT');
  const render = () => {
    const t = input.value / 1000, e = t * t * (3 - 2 * t), a = angle * (1 - e);
    const o = [origin[0] + (target[0] - origin[0]) * e, origin[1] + (target[1] - origin[1]) * e];
    const at = s => [o[0] + Math.cos(a) * along(s) * SC, o[1] + Math.sin(a) * along(s) * SC];
    let s = body('gf-', shift) + line(origin, home('g'), 'tr ghost') + line(o, at('g'), 'tr') + line(o, at(pick), 'u');
    s += ORDER.map(k => dot(at(k), 'st') + text(NUM[k], [at(k)[0], at(k)[1] + (k === 'f' ? -16 : 28)], 't-tr')).join('');
    $('figRot').innerHTML = s;
    $('rotSay').textContent = `מרחק מתחנה 1 עד תחנה ${NUM[pick]}: ${mm(Math.hypot(at(pick)[0] - o[0], at(pick)[1] - o[1]) / SC)} יחידות. זווית הקו: ${Math.round(-a * 180 / Math.PI)}°`;
  };
  picker($('rotPick'), ORDER.slice(1), pick, s => { pick = s; render(); });
  input.oninput = render;
  $('rotPlay').onclick = play(input, render);
  render();
}

// ---- 3. compass
{
  let pick = 'd', phase = 0, wrong = false;
  const render = () => {
    const p = home(pick), L = along(pick) * SC, W = p[0] - origin[0], d = wrong ? W : L, end = [target[0] + d, target[1]];
    let s = body('gf-', shift) + line(origin, home('g'), 'tr') + line([target[0] - 15, target[1]], [rest('g')[0] + 25, target[1]], 'tr') + text('u', [rest('g')[0] + 40, target[1] + 5], 't-tr');
    s += ORDER.map(k => dot(home(k), 'st') + text(NUM[k], [home(k)[0], home(k)[1] + 28], 't-tr')).join('') + dot(target, 'st') + text(1, [target[0], target[1] + 28], 't-tr');
    const a = origin, b = wrong ? [p[0], origin[1]] : p;
    if (wrong) s += line(a, b, 'wrong') + line(b, p, 'aux') + text(`${mm(W / SC)}`, [(a[0] + b[0]) / 2, a[1] + 58], 't-x');
    else s += line(a, b, 'u') + text(`${mm(L / SC)}`, [(a[0] + b[0]) / 2 - 16, (a[1] + b[1]) / 2 - 16], 't-tr');
    const legs = (A, B) => { const l = Math.hypot(B[0] - A[0], B[1] - A[1]), top = [(A[0] + B[0]) / 2 + (B[1] - A[1]) / l * 70, (A[1] + B[1]) / 2 - (B[0] - A[0]) / l * 70]; return line(A, top, 'compass') + line(top, B, 'compass') + dot(top, 'v', 5); };
    if (phase === 0) s += legs(a, b);
    if (phase === 1) s += legs(target, end);
    if (phase >= 2) s += line(target, end, wrong ? 'wrong' : 'u') + dot(end, wrong ? 'aux' : 'st') + text(wrong ? '?' : NUM[pick], [end[0], target[1] - 18], wrong ? 't-x' : 't-tr');
    if (phase === 3 && wrong) s += dot(rest(pick), 'st') + text(NUM[pick], [rest(pick)[0], target[1] + 28], 't-tr');
    $('figComp').innerHTML = s;
    const n = NUM[pick];
    $('compSay').textContent = wrong
      ? (phase < 3 ? `מדדת כמה ${n} נמצאת ימינה מ־1: ${mm(W / SC)}. ` : `חסרות ${mm((L - W) / SC)} יחידות: התחנה האמיתית נמצאת ב־${mm(L / SC)}, ואתה סימנת ב־${mm(W / SC)}. `) + 'זה המרחק של מבט העל, והחתך היה יוצא מכווץ.'
      : [`רגל ב־1, רגל ב־${n}, שתיהן על הקו הוורוד. פתיחה: ${mm(L / SC)}.`, 'אותה פתיחה בדיוק. החוד עובר ל־1 שעל הציר האופקי.', `איפה שהרגל השנייה פוגשת את הציר, זו תחנה ${n}.`, `בחזית 1–${n} = ${mm(L / SC)}. על הציר 1–${n} = ${mm(L / SC)}. שווה.`][phase];
    for (const x of document.querySelectorAll('[data-phase]')) x.setAttribute('aria-pressed', +x.dataset.phase === phase);
    $('compWrong').setAttribute('aria-pressed', wrong);
  };
  picker($('compPick'), ORDER.slice(1), pick, s => { pick = s; phase = 0; render(); });
  for (const b of document.querySelectorAll('[data-phase]')) b.onclick = () => { phase = +b.dataset.phase; render(); };
  $('compWrong').onclick = () => { wrong = !wrong; phase = wrong ? 3 : 0; render(); };
  render();
}

// ---- 4. u and v
{
  const input = $('uvN');
  const render = () => {
    const n = +input.value, k = nb.P[n].st, F = front(k), T = nb.T1(n), S = section(n), o = section(1);
    const top = nb.T1(n), axisY = nb.T1(24)[1] < nb.T1(1)[1] ? nb.T1(24)[1] : nb.T1(1)[1];
    let s = body('gf-') + body('gt-') + poly(nb.plate.outer, 'sec');
    s += line(front('a'), front('g'), 'tr') + line(front('a'), F, 'u') + dot(F, 'st');
    s += text(`u = ${mm(along(k))}`, [F[0], F[1] - 26], 't-tr');
    s += line([top[0], axisY], top, 'depth') + dot(top, 'v') + line(top, S, 'aux');
    s += line([o[0], axisY - 34], [S[0], axisY - 34], 'u') + text(`u = ${mm(along(k))}`, [(o[0] + S[0]) / 2 + 30, axisY - 48], 't-tr');
    s += line([S[0], axisY], S, 'depth') + dot(S, 'v') + text(`v = ${mm(S[1] - axisY)}`, [S[0] + 52, S[1] + 5], 't-y');
    s += text('Π₂', [210, -240]) + text('Π₁', [215, 425]) + text('A–A', [590, 462], 't-p');
    $('figUV').innerHTML = s;
    $('uvSay').textContent = `קודקוד של תחנה ${NUM[k]}. את u = ${mm(along(k))} קוראים בחזית לאורך העקבה, את v = ${mm(S[1] - axisY)} קוראים במבט העל. שניהם יחד נותנים את מקומו בחתך.`;
  };
  input.oninput = render;
  render();
}

// ---- 5. the two methods, one shape
{
  const B = nb.plate.outer, raw = nb.plateAt.map((_, i, all) => all[23 - i]); // same face seen from the other side: n ↔ 25−n
  const mean = ps => ps.reduce((m, p) => [m[0] + p[0] / ps.length, m[1] + p[1] / ps.length], [0, 0]);
  const cA = mean(raw), cB = mean(B), d = (p, q) => [p[0] - q[0], p[1] - q[1]];
  const a = d(raw[11], raw[0]), b = d(B[11], B[0]);
  let turn = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]);
  turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  const place = [700, 260], from = [260, 260], input = $('cmpT');
  const render = () => {
    const t = input.value / 1000, e = t * t * (3 - 2 * t), ang = turn * e, c = Math.cos(ang), s = Math.sin(ang);
    const to = [from[0] + (place[0] - from[0]) * e, from[1] + (place[1] - from[1]) * e];
    const blue = raw.map(p => { const [x, y] = d(p, cA); return [to[0] + c * x - s * y, to[1] + s * x + c * y]; });
    const yellow = B.map(p => [p[0] - cB[0] + place[0], p[1] - cB[1] + place[1]]);
    $('figCmp').innerHTML = poly(yellow, 'sec') + poly(blue, 'sec other') + text('שיטת התחנות', [place[0], 500], 't-p') + text('החלפת לוחות x₂₄', [from[0], 500], 't-y');
    const gap = Math.max(...blue.map((p, i) => Math.hypot(p[0] - yellow[i][0], p[1] - yellow[i][1])));
    $('cmpSay').textContent = t === 1 ? `מונחות זו על זו. הפער הגדול ביותר בין 24 הקודקודים: ${(gap / nb.K).toFixed(6)} יחידות.` : `סיבוב: ${Math.round(Math.abs(ang) * 180 / Math.PI)}°. קנה מידה: ×1.`;
  };
  input.oninput = render;
  $('cmpPlay').onclick = play(input, render);
  render();
}

// ---- 7. A–A and D–D side by side, same stages from the two notebook solutions
{
  const stages = [
    ['מוצאים את העקבה', 'השאלה: באיזה מבט המישור הוא קו ישר?', 'ב־A–A הקו בחזית. ב־D–D הקו במבט העל.', 'מישור שניצב ללוח נראה עליו כקו. שם, ורק שם, כל החתך יושב על קו אחד.'],
    ['מסמנים תחנות', 'תחנה בכל מקום שבו העקבה חוצה קו של הגוף, בסדר לאורך העקבה.', '7 תחנות בחזית מול 9 תחנות במבט העל. ב־A–A תחנה מסתירה עומקים, ב־D–D היא מסתירה גבהים.', 'תחנה מסתירה תמיד את הכיוון שבו מסתכלים על אותו מבט.'],
    ['משכיבים את העקבה: ציר u', 'מחוגה לאורך העקבה, כל המרחקים מתחנה 1, אל קו אופקי פנוי.', 'המבט שבו שמים את רגלי המחוגה: החזית ב־A–A, מבט העל ב־D–D.', 'העקבה מקבילה ללוח שבו היא מצוירת, ולכן אורכה שם אמיתי. מחוגה שומרת מרחק ומשנה רק כיוון.'],
    ['אנך מכל תחנה', 'הכול. זו אותה פעולה בדיוק.', 'כלום, חוץ ממספר האנכים.', 'לכל הקודקודים של תחנה יש אותו מקום לאורך העקבה, כלומר אותו u.'],
    ['מעבירים את הכיוון השני: v', 'קו אופקי מהקודקוד אל האנך של התחנה שלו.', 'ב־A–A קו כחול ממבט העל, שנושא עומק. ב־D–D קו ירוק מהחזית, שנושא גובה.', 'v הוא הכיוון השני שחי בתוך המישור. מישור ניצב ל־Π₂ מכיל את כיוון העומק. מישור ניצב ל־Π₁ מכיל את כיוון הגובה.'],
    ['מחברים ומקווקווים', 'סדר לפי פאות, סגירה, קווקוו של חומר בלבד.', 'הצורה עצמה. השיטה לא.', 'u ו־v מאונכים ושניהם באורך אמיתי, ולכן מה שנבנה מהם הוא החתך בגודלו האמיתי. כך גם מזהים תרגיל חדש: המישור הוא קו באחד המבטים, ומבקשים גודל אמיתי.'],
  ];
  const draw = (svg, book, st) => {
    const all = [...book.given, ...book.actions.flatMap(a => a.ops)];
    const is = re => all.filter(o => o.id && re.test(o.id));
    const pts = list => list.map(o => dot(o.p, o.cls.includes('station') ? 'st' : 'v', o.cls.includes('station') ? 6.5 : 4.5)).join('');
    const lines = (list, cls) => list.map(o => line(o.a, o.b, cls)).join('');
    let s = lines(all.filter(o => o.t === 'line' && o.cls === 'solid'), 'body') + lines(is(/^g-trace$/), 'tr');
    if (st >= 1) s += pts(all.filter(o => o.t === 'pt' && o.cls.includes('station') && !/^s-/.test(o.id)));
    if (st >= 2) s += lines(is(/^u-line$/), 'tr') + pts(is(/^s-/));
    if (st >= 3) s += lines(is(/^uv-/), 'aux');
    if (st >= 4) s += lines(is(/^uh-/).filter(o => o.role === 'y'), 'y') + lines(is(/^uh-/).filter(o => o.role === 'z'), 'z') + pts(is(/^sv-/));
    if (st >= 5) s += poly(book.plate.outer, 'fill') + lines(is(/^pl-/), 'sec');
    const xy = all.flatMap(o => o.t === 'pt' ? [o.p] : o.t === 'line' && !o.cls.includes('aux') ? [o.a, o.b] : []).filter(p => p[0] > -260 && p[1] > -330);
    const xs = xy.map(p => p[0]), ys = xy.map(p => p[1]), x0 = Math.min(...xs) - 15, y0 = Math.min(...ys) - 15;
    svg.setAttribute('viewBox', [x0, y0, Math.max(...xs) + 15 - x0, Math.max(...ys) + 15 - y0].map(f).join(' '));
    svg.innerHTML = s;
  };
  const input = $('twoT');
  const render = () => {
    const i = +input.value, [title, same, diff, why] = stages[i];
    draw($('figTwoA'), nb, i); draw($('figTwoD'), ddBook, i);
    $('twoTitle').textContent = title; $('twoSame').textContent = same; $('twoDiff').textContent = diff; $('twoWhy').textContent = why;
    $('twoN').textContent = `${i + 1} / 6`;
    $('twoPrev').disabled = i === 0; $('twoNext').disabled = i === 5;
  };
  input.oninput = render;
  $('twoPrev').onclick = () => { input.value = +input.value - 1; render(); };
  $('twoNext').onclick = () => { input.value = +input.value + 1; render(); };
  render();
}
