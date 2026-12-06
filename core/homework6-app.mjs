import { ITEMS, lectureEntry } from '../topics/lecture7-data.mjs';
import { SCALE, ON_PAGE } from '../topics/lecture7-blocks.mjs';
import { sectionArea, toTrueSize } from '../topics/lecture7-sections.mjs';
import { lectureDrawing } from './lecture7-drawing.mjs';
import { projector } from './geometry.mjs';

const $ = s => document.querySelector(s);
const g = v => +(v / SCALE).toFixed(2);
const frame = (iso) => ({ active: null, waiting: null, previous: [], points: [], outlineAll: true, final: true, iso, hidden: true,
  layers: { guides: false, labels: false, hidden: true }, focus: null, face: null, section: null, choice: null, selectable: false });
const AXES = { front: ['x', 'z'], top: ['x', 'y'], side: ['y', 'z'] };
const NAME = { front: 'Π₂ · חזית', top: 'Π₁ · על', side: 'Π₃ · צד שמאל' };

// One stage = a question, a ladder of hints (direction → sign in the drawing → next step), the answer and a self-check.
function stage(n, title, question, hints, answer, check) {
  return `<section class="hw6-stage"><h3><span class="num">${n}</span>${title}</h3><p class="hw6-q">${question}</p>
    <div class="hw6-ladder" data-hints>${hints.map((h, i) => `<div class="reveal" hidden><b>רמז ${i + 1}</b> ${h}</div>`).join('')}
    <div class="reveal answer" hidden><b>תשובה</b> ${answer}</div>
    <div><button data-next>רמז הבא</button></div></div>
    ${check ? `<p class="hw6-check"><strong>מה לבדוק לפני שממשיכים</strong></p><ul class="hw6-check">${check.map(c => `<li>${c}</li>`).join('')}</ul>` : ''}</section>`;
}

const table = (head, rows) => `<table class="hw6-table"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${
  rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;

function solidStages(entry) {
  const s = entry.solid, [W, D, H] = [s.W, s.D, s.H].map(g);
  const verts = new Map();
  for (const e of s.edges) for (const p of [e.a, e.b]) verts.set(p.map(v => Math.round(v * 100)).join(','), p.map(g));
  const points = [...verts.values()].sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);
  const stops = [0, 1, 2].map(i => [...new Set(points.map(p => p[i]))].sort((a, b) => a - b));
  const strokes = {};
  for (const st of entry.steps) if (st.stroke) (strokes[st.stroke.view] ??= []).push(st.stroke);
  const counts = Object.keys(AXES).map(v => `${NAME[v]}: ${strokes[v]?.length ?? 0}`).join(' · ');
  const lineText = r => {
    const [a, b] = [r.a, r.b].map(p => ON_PAGE[r.view](p).map(g)), [u, v] = AXES[r.view];
    return `(${u}=${a[0]}, ${v}=${a[1]}) ← → (${u}=${b[0]}, ${v}=${b[1]}) · ${r.vis ? 'קו רציף' : 'קו מקווקו (נסתר)'}`;
  };
  const lines = Object.entries(strokes).map(([v, rs]) => `<strong>${NAME[v]}</strong><ul>${rs.map(r => `<li>${lineText(r)}</li>`).join('')}</ul>`).join('');
  const levels = stops[2].map(z => {
    const ps = points.filter(p => p[2] === z);
    return [z, ps.map(p => `(${p[0]}, ${p[1]})`).join(' · ')];
  });
  return [
    stage(1, 'קוראים את הנתון', 'רשמו בדף: הרוחב, העומק והגובה הכוללים, ורשימת תחנות על כל ציר. מאיזה מבט קוראים כל מידה?',
      ['רוחב וגובה כוללים נקראים מהחזית. העומק הכולל נקרא מהעל או מהצד.',
       'תחנה היא מקום שבו קו משנה כיוון או שנגמר קפל. עוברים על כל מבט ורושמים את הערכים על ציר אחד בכל פעם.',
       `תחנות x: ${stops[0].join(', ')}. תחנות y: ${stops[1].join(', ')}. תחנות z: ${stops[2].join(', ')}.`],
      `רוחב ${W}, עומק ${D}, גובה ${H}. תחנות x: ${stops[0].join(', ')}. y: ${stops[1].join(', ')}. z: ${stops[2].join(', ')}.`,
      ['הרוחב והגובה נקראו מאותו מבט (חזית)', 'כל תחנה מופיעה לפחות פעם אחת בשרטוט הנתון', 'לא רשמתם מידה שלא מופיעה על הרשת']),
    stage(2, 'משלימים את הקווים החסרים בשלושת המבטים', 'לפני שמשרטטים: באיזה מבט חסרים הכי הרבה קווים, ומה מראה לכם את זה?',
      ['השוו בין שלושת המבטים: ' + entry.infer,
       `קפל או קצה שנראה במבט אחד חייב להופיע (כקו, או כנקודה אם הוא מקביל לכיוון ההסתכלות) בשני האחרים. חפשו תחנה שמופיעה במבט אחד ונעלמת בשני.`,
       `מספר הקווים החסרים לפי מבט: ${counts}.`],
      `${lines}<p>${counts}. בקו מקווקו משרטטים קצה שמכוסה בחומר קרוב יותר לצופה. בצד שמאל העומק y נמדד מהשפה הקדמית, ולכן הוא מתהפך בפריסה.</p>`,
      ['אותו x בחזית ובעל', 'אותו גובה z בחזית ובצד', 'אותו עומק y בעל ובצד', 'כל קו מקווקו באמת מוסתר מאחורי פאה', 'לא הוספתם קו שאין לו קצה אמיתי בגוף']),
    stage(3, 'איזומטריה: קופסה, סרגל תחנות, ובנייה מלמטה למעלה', 'מאיפה מתחילים באיזומטריה, ובאיזה סדר בונים?',
      ['מנקודה A. ציר z למעלה (90°), ציר x בכיוון −x ב־30° וציר y בכיוון −y ב־150° מהאופק.',
       `קופסה בקו דק: ${W} לאורך x, ${D} לאורך y ו־${H} לאורך z. רק מקבילות לצירים. אחר כך סרגל תחנות על שלושת הצירים מ־A.`,
       'בונים לפי גבהים: קודם הבסיס (z=0), אחר כך מעלים כל פינה לגובה שלה, ואז משלימים מפלסים. כל נקודה חדשה: שלוש הזזות מקבילות לצירים מנקודה שכבר סומנה.'],
      `נקודות לפי גובה (x, y):${table(['z', 'הנקודות'], levels)}<p>מחברים רק קצוות שיש בין שתי הנקודות שלהם קצה אמיתי. קצה שמסתתר מאחורי גוף גבוה וקרוב לצופה (מבט מלפנים, משמאל ומלמעלה) מקווקו. [השלמה] כיוון המבט לא נתון בשקופית.</p>`,
      ['קווים מקבילים בגוף נשארים מקבילים באיזומטריה', 'כל נקודה נמצאה בשלוש הזזות בלבד', 'אורך על ציר נמדד באותה יחידה בכל שלושת הצירים', 'קו נטוי נבנה משתי נקודות ולא נמדד בזווית']),
    stage(4, 'בודקים את הכול', 'איך מוודאים שהשרטוט שלם, בלי להסתכל בתשובה?',
      ['בחרו קודקוד אחד וחפשו אותו בארבעה שרטוטים: חזית, על, צד ואיזומטריה.',
       `בגוף יש ${points.length} קודקודים ו־${s.edges.length} קצוות. ספרו כמה קצוות מופיעים בשרטוט שלכם.`],
      'השוו עם השרטוט המושלם למטה: שלושת המבטים והאיזומטריה.', null),
  ];
}

function cutStages(entry) {
  const k = 24, offset = 25, cut = entry.cut;
  const unit = p => [(p[0] - offset) / k, (p[1] - offset) / k, p[2] / k].map(v => +v.toFixed(2));
  const rows = entry.rings.flatMap((ring, ri) => ring.map(p => ({ ring: ri, p })));
  const ptName = i => String(i + 1);
  const t = rows.map(({ p }, i) => ({ n: ptName(i), xyz: unit(p), uv: toTrueSize(cut, p).map(v => +(v / k).toFixed(2)) }));
  const areas = entry.rings.map(r => Math.abs(sectionArea(cut, r)) / k / k);
  const us = t.slice(0, entry.rings[0].length).map(r => r.uv[0]), len = +(Math.max(...us) - Math.min(...us)).toFixed(2);
  const area = +(areas[0] - (areas[1] ?? 0)).toFixed(2);
  return [
    stage(1, 'קוראים את מישור החיתוך', 'בחזית A–A מופיע כקו נטוי. מה זה אומר על המישור, ומה עדיין אי אפשר לדעת מהחזית?',
      ['קו בחזית: המישור ניצב ללוח החזית. כל נקודה על המישור נראית בחזית על הקו.',
       'מהחזית יודעים x ו־z של כל נקודת חיתוך, אבל לא את העומק y.',
       'צריך את מבט העל כדי לדעת איפה על כל צלע נמצאת נקודת החיתוך.'],
      'המישור ניצב ל־Π₂ ולכן נראה כקו. החיתוך קובע x,z מהחזית ואת y מהעל.',
      ['סימנתם את העקבה על כל הגוף, גם על קווי הכיס המקווקווים', 'ידעתם איזה צד של המישור שומרים']),
    stage(2, 'מוצאים את נקודות החיתוך', 'כמה נקודות חיתוך יש במעטפת, וכמה בכיס? איך סופרים בלי לפספס?',
      ['עוברים צלע אחר צלע. לכל צלע שואלים אם העקבה פוגשת אותה. מסמנים כל מפגש במספר.',
       'מורידים קו צמד מכל מפגש בחזית אל היטל אותה צלע בעל, ושם מסמנים את הנקודה.',
       'העקבה חוצה את הכיס לפני התקרה שלו, ולכן יש גם ארבע נקודות פנימיות.'],
      `${entry.rings.map(r => r.length).join(' + ')} נקודות.${table(['נקודה', 'x', 'y', 'z'], t.map(r => [r.n, ...r.xyz]))}<p>[השלמה] הערכים נקראו מהשרטוט, באחד = משבצת.</p>`,
      ['בחזית כל הנקודות על קו אחד', 'בעל כל נקודה על הצלע שלה', 'מחברים רק נקודות של אותה פאה']),
    stage(3, 'גודל אמיתי: ציר עזר ומעבר ללוח מקביל', 'למה לא מודדים את החתך ישירות מהחזית או מהעל? איך מקבלים את הצורה האמיתית?',
      ['העקבה נוטה בחזית ולכן החתך מתקצר בשני המבטים. כל קטע בחתך שמקביל לעקבה נמצא במישור מקביל ללוח החזית, ולכן אורכו בחזית הוא האורך האמיתי שלו.',
       'מציירים ציר עזר מקביל לעקבה. מכל נקודה על העקבה מעבירים ניצב.',
       'על כל ניצב מעתיקים את העומק y מהעל, מאותו קו ייחוס ובאותו צד.'],
      `קואורדינטות על לוח העזר (u לאורך העקבה, v עומק):${table(['נקודה', 'u', 'v'], t.map(r => [r.n, ...r.uv]))}<p>אורך הקטע האמיתי לאורך העקבה (מהנקודה הרחוקה ביותר שמאלה עד הרחוקה ימינה): ${len} יחידות. הוא נמדד בחזית לאורך העקבה, ולא בעל.</p><p>מחברים את הטבעת החיצונית ואת הפנימית בנפרד. הכיס נשאר ריק.</p>`,
      ['המרחקים לאורך העקבה הועתקו כפי שהם', 'כל העומקים נמדדו מאותו קו ייחוס', 'הצורה הפנימית נמצאת בתוך החיצונית']),
    stage(4, 'קווקוו ובדיקה', 'איפה מקווקוו, ואיך בודקים שהחתך נכון?',
      ['מקווקוו רק במקום שהמישור עובר בחומר. הכיס הוא חלל ולכן נשאר ריק.',
       'ספרו את הצלעות ובדקו שכל זוג נקודות שכנות על אותה פאה.'],
      `שטח החתך (חיצוני פחות פנימי) בערך ${area} יחידות רשת מרובעות. [השלמה] רק לבדיקת סבירות.`,
      ['הצורה הפנימית מחוץ לשטח הקווקוו', 'אורכי הצלעות בלוח העזר הגיוניים לעומת החזית']),
  ];
}


// Step player: the same drawing the lab builds, one action at a time, with what/why under it.
function playerHTML(id) {
  return `<section class="hw6-stage hw6-player" id="${id}"><div class="hw6-pbar"><button data-p="prev">‹ הקודם</button><output></output><button data-p="next">הבא ›</button>
    <label><input type="range" min="0" value="0"> צעד</label></div><div class="hw6-fig"></div><div class="hw6-ptext"></div></section>`;
}
function wirePlayer(root, entry, steps, iso) {
  const range = root.querySelector('input'), out = root.querySelector('output');
  range.max = steps.length - 1;
  const markTypes = ['mark', 'cut-mark', 'true-mark', 'iso-mark'];
  const draw = () => {
    const i = +range.value, active = steps[i], previous = steps.slice(0, i);
    const pts = new Map();
    for (const st of previous) if (markTypes.includes(st.type) && st.end) pts.set(st.end.name, { ...st.end, omit: st.type === 'iso-mark' ? [] : st.type === 'true-mark' ? ['front', 'top', 'side'] : st.type === 'cut-mark' ? ['side'] : ['front', 'top', 'side'].filter(v => v !== st.view) });
    for (const f of active.feature ?? []) if (f.name) pts.set(f.name, active.type === 'iso-guide' && f.name === active.end?.name ? { ...f, omit: ['iso'] } : f);
    const state = { ...frame(iso), active, previous, points: [...pts.values()], outlineAll: active.type === 'finish' || active.type === 'true-finish',
      final: active.type === 'finish' || active.type === 'true-finish', layers: { guides: true, labels: true, hidden: true }, focus: active.focus };
    root.querySelector('.hw6-fig').innerHTML = lectureDrawing(entry, state);
    out.textContent = `צעד ${i + 1} מתוך ${steps.length}`;
    root.querySelector('.hw6-ptext').innerHTML = `<p class="l7-chapter">${active.chapter}</p><h4>${active.title}</h4><p><strong>מה מציירים</strong><br>${active.what}</p><p><strong>למה</strong><br>${active.why}</p>`;
  };
  range.oninput = draw;
  root.querySelector('[data-p=prev]').onclick = () => { range.value = Math.max(0, +range.value - 1); draw(); };
  root.querySelector('[data-p=next]').onclick = () => { range.value = Math.min(+range.max, +range.value + 1); draw(); };
  draw();
}

// 3D illustration of the cutting plane: the solid's edges in isometry and the section polygon filled.
function planeFigure(entry) {
  const P = projector(entry.solid).iso('left'), pts = entry.solid.edges.flatMap(e => [P(e.a), P(e.b)]);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], k = Math.min(380 / (x1 - x0), 240 / (y1 - y0));
  const m = p => { const [u, v] = P(p); return [30 + (u - x0) * k, 270 - (v - y0) * k].map(n => +n.toFixed(1)); };
  const line = e => { const [a, b] = [m(e.a), m(e.b)]; return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="given"/>`; };
  const poly = r => 'M ' + r.map(p => m(p).join(' ')).join(' L ') + ' Z';
  const w = 30 + (x1 - x0) * k + 30;
  return `<svg class="l7-diagram" viewBox="0 0 ${Math.max(w, 460)} 300" role="img" aria-label="המישור החותך בתוך הפירמידה, במבט מרחבי"><defs><pattern id="hw6HatchB" patternUnits="userSpaceOnUse" width="9" height="9" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="9" stroke="#e8edf3" stroke-width="1.1"/></pattern></defs>
    ${entry.solid.edges.map(line).join('')}
    <path d="${entry.rings.map(poly).join(' ')}" fill-rule="evenodd" fill="url(#hw6HatchB)" stroke="#ffcd5a" stroke-width="2.4"/>
    <text x="${Math.max(w, 460) / 2}" y="22" text-anchor="middle" style="font-size:15px;fill:#cfd6e6" direction="rtl">המישור החותך A–A (בצהוב) בתוך הפירמידה</text></svg>`;
}


// Large, hand-drawable construction of the true-size section A–A, stage by stage.
const TS_STAGES = [
  ['הנתון: חזית, על ועקבת A–A', 'בחזית A–A היא קו נטוי. הנקודות שבהן הקו פוגש את צלעות הפירמידה ואת דפנות הכיס הן נקודות החתך. בחזית נראות רק ארבע תחנות, כי בכל תחנה מתלכדות שתי נקודות: אחת מלפנים ואחת מאחור.'],
  ['ציר עזר מקביל ל־A–A', 'מרחיקים מהעקבה, במקום פנוי בדף, קו דק מקביל לה. זהו ציר העזר. הוא מייצג את מישור הסימטריה של הגוף (עומק y = 0).'],
  ['קווי הטלה ניצבים לעקבה', 'מכל תחנה על העקבה מעבירים קו דק שניצב לעקבה, עד מעבר לציר העזר. המיקום לאורך העקבה כבר אמיתי: כל מרחק שנמדד לאורך A–A בחזית הוא אורך אמיתי, כי כיוון העקבה מקביל ללוח החזית.'],
  ['מעתיקים עומקים מהעל', 'מהעל קוראים את העומק y של כל נקודה, ממרכז הגוף (הקו האמצעי). על כל קו ניצב מודדים מציר העזר את העומק הזה, פעם לכל כיוון (+y ו־−y). כל תחנה נותנת שתי נקודות, כי בחזית התחנה מכסה שתי נקודות.'],
  ['מחברים לפי פאות', 'מחברים את ארבע נקודות המעטפת לטרפז (החיצוני), ואת ארבע נקודות הכיס למלבן (הפנימי). כל קו מחבר שתי נקודות של אותה פאה.'],
  ['קווקוו ובדיקה', 'מקווקוו רק את החומר: בין הטרפז למלבן. הכיס נשאר ריק. בודקים שהעומקים סימטריים משני צדי ציר העזר.'],
];
function trueSizeFigure(entry, stage) {
  const K = 88, X0 = 190, Z0 = 330, f = 5;
  const cut = entry.cut, pts = entry.rings.flatMap((r, ri) => r.map((p, i) => ({ n: ri * 4 + i + 1, X: (p[0] - 25) / 24, Y: (p[1] - 25) / 24, Z: p[2] / 24, p })));
  pts.forEach(q => { [q.u, q.v] = toTrueSize(cut, q.p).map(v => v / 24); });
  const fp = (X, Z) => [X0 + X * K, Z0 - Z * K], tp = (X, Y) => [X0 + X * K, 590 + Y * K];
  const tx = cut.u[0], tz = cut.u[2], tn = Math.hypot(tx, tz), ux = tx / tn, uz = tz / tn;
  const zc = (cut.origin[2]) / 24, T0 = fp(0, zc), tdir = [ux, -uz], nrm = [uz, ux];
  const along = u => [T0[0] + tdir[0] * u * K, T0[1] + tdir[1] * u * K];
  const D = 4.4, off = (u, v) => { const a = along(u); return [a[0] + nrm[0] * (D + v) * K, a[1] + nrm[1] * (D + v) * K]; };
  const L = (a, b, c, extra = '') => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" class="${c}" ${extra}/>`;
  const dot = (p, label, c = '#ffcd5a') => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="${c}"/><text x="${(p[0] + 7).toFixed(1)}" y="${(p[1] - 6).toFixed(1)}" class="hw6t">${label}</text>`;
  let o = `<defs><pattern id="hw6h" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="#b4b9b2" stroke-width="1.2"/></pattern></defs>`;
  const base = [[-1, 0], [1, 0]], apex = [0, 2.4], pk = .32, ph = 1.35;
  o += `<g class="hw6s">` + L(fp(-1, 0), fp(1, 0), 'hw6l') + L(fp(-1, 0), fp(...apex), 'hw6l') + L(fp(1, 0), fp(...apex), 'hw6l') +
    [[-pk, 0, -pk, ph], [pk, 0, pk, ph], [-pk, ph, pk, ph]].map(([a, b, c, d]) => L(fp(a, b), fp(c, d), 'hw6l hw6d')).join('') + `</g>`;
  o += `<text x="${X0 - 40}" y="${Z0 - 235}" class="hw6t">חזית Π₂</text><text x="${X0 - 40}" y="${478}" class="hw6t">על Π₁</text>`;
  o += [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, 1], [-1, 1, 1, -1]].map(([a, b, c, d]) => L(tp(a, b), tp(c, d), 'hw6l')).join('') +
    [[-pk, -pk, pk, -pk], [pk, -pk, pk, pk], [pk, pk, -pk, pk], [-pk, pk, -pk, -pk]].map(([a, b, c, d]) => L(tp(a, b), tp(c, d), 'hw6l hw6d')).join('');
  const t1 = along(-1.35), t2 = along(1.35);
  o += L(t1, t2, 'hw6trace') + `<text x="${t2[0] + 6}" y="${t2[1]}" class="hw6t" style="fill:#ff7ab6">A–A</text>`;
  const stations = [...new Map(pts.map(q => [q.u.toFixed(3), q])).values()].sort((a, b) => a.u - b.u);
  for (const q of stations) o += dot(fp(q.X, q.Z), pts.filter(r => Math.abs(r.u - q.u) < 1e-3).map(r => r.n + '₂').join('='), '#ffcd5a');
  for (const q of pts) o += dot(tp(q.X, q.Y), `${q.n}₁`, '#7fb2f5');
  if (stage >= 1) {
    const a = off(-1.3, 0), b = off(1.1, 0);
    o += L(a, b, 'hw6axis') + `<text x="${a[0] - 20}" y="${a[1] + 22}" class="hw6t">ציר עזר ∥ A–A (y = 0)</text>`;
  }
  if (stage >= 2) for (const q of stations) o += L(along(q.u), off(q.u, 1.35), 'hw6proj');
  if (stage >= 3) {
    for (const q of pts) {
      const P = off(q.u, q.v);
      o += L(off(q.u, 0), P, 'hw6depth') + dot(P, String(q.n), '#6fcf97');
    }
    o += pts.slice(0, 4).map(q => L(tp(q.X, 0), tp(q.X, q.Y), 'hw6depth')).join('');
  }
  if (stage >= 4) {
    const path = r => 'M ' + r.map(q => off(q.u, q.v).map(n => n.toFixed(1)).join(' ')).join(' L ') + ' Z';
    const outer = pts.slice(0, 4), inner = pts.slice(4);
    o += `<path d="${path(outer)} ${path(inner)}" fill="${stage >= 5 ? 'url(#hw6HatchB)' : 'none'}" fill-rule="evenodd" stroke="#fff" stroke-width="2.4"/>`;
    o += `<text x="${off(0, -1.6)[0] - 20}" y="${off(0, -1.6)[1] + 38}" class="hw6t">A–A בגודל אמיתי</text>`;
  }
  const rows = pts.map(q => `<tr><td>${q.n}</td><td>${(q.u * f).toFixed(1)}</td><td>${(Math.abs(q.v) * f).toFixed(1)}</td></tr>`).join('');
  return `<svg class="hw6-ts" viewBox="0 0 900 720" role="img" aria-label="בניית החתך בגודל אמיתי, שלב ${stage + 1}"><defs><pattern id="hw6HatchB" patternUnits="userSpaceOnUse" width="9" height="9" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="9" stroke="#e8edf3" stroke-width="1.1"/></pattern></defs>${o}</svg>`;
}
function trueSizeSection(entry) {
  const f = 5, pts = entry.rings.flatMap(r => r), us = pts.map(p => toTrueSize(entry.cut, p)[0] / 24 * f);
  return `<section class="hw6-stage" id="hw6TS"><h3>החתך בגודל אמיתי: שרטוט מלא צעד אחר צעד</h3>
    <p>במטלה אין מידות. כדי שתוכלו לשרטט בדף, קבעתי שצלע הבסיס שווה ל־10 יחידות (למשל 10 משבצות), וכל המידות שנמדדו מהשרטוט במטלה מוצגות ביחס לכך. [השלמה] הפרופורציות נקראו מהאיור: גובה הפירמידה כ־12, צלע הכיס כ־3.3 וגובה הכיס כ־6.8.</p>
    <div class="hw6-pbar"><button data-ts="prev">‹ הקודם</button><output></output><button data-ts="next">הבא ›</button></div>
    <div class="hw6-fig"></div><div class="hw6-ptext"></div>
    <p class="hw6-q">אורך החתך לאורך A–A, מהנקודה השמאלית ביותר עד הימנית ביותר: ${(Math.max(...us) - Math.min(...us)).toFixed(1)} יחידות.</p>
    <table class="hw6-table"><tr><th>נקודה</th><th>מיקום לאורך A–A (u)</th><th>עומק |y| מהעל</th></tr>${
      entry.rings.flatMap(r => r).map((p, i) => { const [u, v] = toTrueSize(entry.cut, p); return `<tr><td>${i + 1}</td><td>${(u / 24 * f).toFixed(1)}</td><td>${(Math.abs(v) / 24 * f).toFixed(1)}</td></tr>`; }).join('')}</table>
    <p class="ref">u נמדד מנקודת המפגש של A–A עם ציר הסימטריה של הפירמידה. y נמדד מהקו האמצעי של מבט העל.</p></section>`;
}
function wireTrueSize(entry) {
  const root = $('#hw6TS'); if (!root) return;
  let i = 0;
  const draw = () => {
    root.querySelector('.hw6-fig').innerHTML = trueSizeFigure(entry, i);
    root.querySelector('output').textContent = `שלב ${i + 1} מתוך ${TS_STAGES.length}`;
    root.querySelector('.hw6-ptext').innerHTML = `<h4>${TS_STAGES[i][0]}</h4><p>${TS_STAGES[i][1]}</p>`;
  };
  root.querySelector('[data-ts=prev]').onclick = () => { i = Math.max(0, i - 1); draw(); };
  root.querySelector('[data-ts=next]').onclick = () => { i = Math.min(TS_STAGES.length - 1, i + 1); draw(); };
  draw();
}

function figures(entry) {
  const mk = iso => `<div class="hw6-fig">${lectureDrawing(entry, frame(iso))}</div>`;
  return entry.kind === 'cut' ? `<h3>השרטוט המושלם</h3>${mk(false)}` :
    `<h3>השרטוט המושלם · שלושה מבטים</h3>${mk(false)}<h3>השרטוט המושלם · איזומטריה</h3>${mk(true)}`;
}

function show(id) {
  const entry = lectureEntry(id);
  const src = `assets/lecture7/${id}.png`;
  const stages = entry.kind === 'cut' ? cutStages(entry) : solidStages(entry);
  const open = entry.kind === 'cut' ? `lecture7.html?item=${id}` : `lecture7.html?item=${id}&part=iso`;
  $('#hw6Body').innerHTML = `<div class="hw6-body"><h2>${entry.kind === 'cut' ? 'שאלה 1' : 'שאלה 2'} · ${entry.title}</h2>
    <div class="hw6-given"><a href="${src}" target="_blank" rel="noopener"><img src="${src}" alt="הנתון מההרצאה: ${entry.title}"></a>
    <div><p>${entry.given}</p><p>${entry.clue}</p><p class="ref">${entry.note}</p>
    <a class="hw6-open" href="${open}">פתחו את אותה בנייה צעד אחר צעד במעבדה ›</a></div></div>
    ${entry.kind === 'cut' ? `<section class="hw6-stage"><h3>איך נראה המישור A–A</h3>
      <p>בחזית המישור נראה כקו נטוי כי הוא ניצב ללוח החזית. במרחב הוא פרוסה ישרה ונטויה שחותכת את הפירמידה ואת הכיס שבתוכה. השטח הצהוב הוא החתך: הטבעת החיצונית היא החומר, והמלבן הפנימי הוא חלל הכיס. אפשר לסובב את אותו גוף במודל של <a href="lecture7.html?item=cut-13">הדף בלימוד המודרך</a> ולהפעיל ״חתך זמני״.</p>
      <div class="hw6-fig">${planeFigure(entry)}</div></section>` : ''}
    <section class="hw6-stage"><h3>השרטוט נבנה לפניך, צעד אחר צעד</h3>
      <p>עברו על הצעדים עם החצים. בכל צעד רואים איזה קו או נקודה נוספו, ומתחת מה מציירים ולמה.
      ${entry.kind === 'cut' ? '' : '<button id="hw6PartP" aria-pressed="true">שלושה מבטים</button> <button id="hw6PartI" aria-pressed="false">איזומטריה</button>'}</p>
      ${playerHTML('hw6Player')}</section>
    ${entry.kind === 'cut' ? trueSizeSection(entry) : ''}
    ${stages.join('')}<section class="hw6-stage" id="hw6Final"><h3>בדיקה מול הפתרון</h3><p>רק אחרי שסיימתם בדף.</p>
    <button id="hw6Reveal">הצג את השרטוט המושלם</button><div id="hw6Figs" hidden>${figures(entry)}</div></section></div>`;
  for (const box of document.querySelectorAll('[data-hints]')) {
    const items = [...box.querySelectorAll('.reveal')], btn = box.querySelector('[data-next]');
    let shown = 0;
    btn.onclick = () => {
      items[shown++].hidden = false;
      btn.textContent = shown === items.length - 1 ? 'הצג את התשובה' : 'רמז הבא';
      if (shown === items.length) btn.hidden = true;
    };
  }
  const setPlayer = iso => wirePlayer($('#hw6Player'), entry, iso ? entry.iso.steps : entry.steps, iso);
  setPlayer(false);
  wireTrueSize(entry);
  if ($('#hw6PartI')) {
    $('#hw6PartP').onclick = () => { setPlayer(false); $('#hw6PartP').setAttribute('aria-pressed', true); $('#hw6PartI').setAttribute('aria-pressed', false); };
    $('#hw6PartI').onclick = () => { setPlayer(true); $('#hw6PartI').setAttribute('aria-pressed', true); $('#hw6PartP').setAttribute('aria-pressed', false); };
  }
  $('#hw6Reveal').onclick = () => { $('#hw6Figs').hidden = false; $('#hw6Reveal').hidden = true; };
  for (const b of document.querySelectorAll('#hw6Tabs button')) b.setAttribute('aria-pressed', b.dataset.id === id);
  history.replaceState(null, '', `?item=${id}`);
}

const wanted = ITEMS.filter(i => i.kind === 'block' || i.id === 'cut-13');
$('#hw6Tabs').innerHTML = wanted.map(i => `<button data-id="${i.id}">${i.kind === 'cut' ? 'שאלה 1 · פירמידה וחתך A–A' : 'שאלה 2 · ' + i.title}</button>`).join('');
for (const b of document.querySelectorAll('#hw6Tabs button')) b.onclick = () => show(b.dataset.id);
const first = new URLSearchParams(location.search).get('item');
show(wanted.some(i => i.id === first) ? first : 'cut-13');
