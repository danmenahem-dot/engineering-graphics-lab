import { ITEMS, lectureEntry } from '../topics/lecture7-data.mjs?v=0cfa527637';
import { SCALE, ON_PAGE } from '../topics/lecture7-blocks.mjs?v=0cfa527637';
import { lectureDrawing } from './lecture7-drawing.mjs?v=0cfa527637';
import { projector } from './geometry.mjs?v=0cfa527637';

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

function cutStages() {
  return [
    stage(1, 'סעיף א׳ · קו החיתוך', 'בחזית A–A פוגש את השרטוט בארבעה מקומות. מה יאפשר למצוא את שמונה הנקודות?',
      ['בכל מפגש בחזית עוברות שתי צלעות בעומקים שונים.', 'מורידים קו צמד אל Π₁ ובוחרים רק את ההיטל של הצלע שהעקבה פגשה בחזית.'],
      'מסמנים את ארבעת הזוגות בחזית ומוצאים במבט העל שמונה נקודות. מחברים את המעטפת 1–2–3–4–1 ואת הכיס 5–6–7–8–5, ובודקים נראות ממעל.',
      ['כל נקודה נמצאת גם על קו הצמד וגם על הצלע המתאימה', 'שתי הלולאות נסגרות']),
    stage(2, 'סעיף ב׳ · חתך בגודל אמיתי', 'איזה לוח נשאר קבוע, ומאיפה מניחים את המחוגה בכל אחד מהמבטים?',
      ['משאירים את Π₂ ובונים x₂₄ במקביל ל־A–A.', 'מודדים במבט העל בניצב מ־x₁₂ ומעתיקים מהציר x₂₄ לאורך האנך החדש.'],
      'לכל נקודה, חוד המחוגה עובר ממפגש קו הצמד עם x₁₂ למפגש האנך החדש עם x₂₄. פתיחת המחוגה נשמרת. מסמנים את מפגש הקשת והאנך, מחברים לפי הפאות ומקווקווים את החומר סביב הכיס.',
      ['כל מרחק מגיע מאותה נקודה במבט העל', 'החלל המלבני נשאר ריק'])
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


function figures(entry) {
  const mk = iso => `<div class="hw6-fig">${lectureDrawing(entry, frame(iso))}</div>`;
  return entry.kind === 'cut' ? `<h3>השרטוט המושלם</h3>${mk(false)}` :
    `<h3>השרטוט המושלם · שלושה מבטים</h3>${mk(false)}<h3>השרטוט המושלם · איזומטריה</h3>${mk(true)}`;
}

function show(id) {
  const entry = lectureEntry(id);
  const src = `assets/lecture7/${id}.png`;
  const stages = entry.kind === 'cut' ? cutStages() : solidStages(entry);
  const open = entry.kind === 'cut' ? 'notebook.html' : `lecture7.html?item=${id}&part=iso`;
  $('#hw6Body').innerHTML = `<div class="hw6-body"><h2>${entry.kind === 'cut' ? 'שאלה 1' : 'שאלה 2'} · ${entry.title}</h2>
    <div class="hw6-given"><a href="${src}" target="_blank" rel="noopener"><img src="${src}" alt="הנתון מההרצאה: ${entry.title}"></a>
    <div><p>${entry.given}</p><p>${entry.clue}</p><p class="ref">${entry.note}</p>
    <a class="hw6-open" href="${open}">פתחו את אותה בנייה צעד אחר צעד במעבדה ›</a></div></div>
    ${entry.kind === 'cut' ? `<section class="hw6-stage" aria-label="בנייה במחברת">
      <h3>השרטוט נבנה פעולה אחר פעולה</h3>
      <iframe class="hw6-notebook" title="מטלה 6 שאלה 1 · גיליון אינטראקטיבי לסעיפים א׳ וב׳" src="notebook.html?embed=1"></iframe>
            <p><a href="notebook.html">סעיף א׳ · קו החיתוך</a> · <a href="notebook.html?part=b">סעיף ב׳ · חתך בגודל אמיתי</a> · <a href="notebook.html?mode=practice">תרגול עצמאי</a></p>
      <p><a href="notebook.html?view=full">גיליון סופי עם קווי עזר</a> · <a href="notebook.html?view=clean">שרטוט נקי להשוואה</a></p></section>` :
      `<section class="hw6-stage"><h3>השרטוט נבנה פעולה אחר פעולה</h3>
      <p>בכל צעד מופיע קו או סימון אחד. אפשר לבחור בנייה של המבטים או איזומטריה.</p>
      <p><button id="hw6PartP" aria-pressed="true">שלושה מבטים</button> <button id="hw6PartI" aria-pressed="false">איזומטריה</button></p>
      ${playerHTML('hw6Player')}</section>`}
    ${entry.kind === 'cut' ? `<section class="hw6-stage"><h3>איך נראה המישור A–A</h3>
      <p>בחזית המישור נראה כקו נטוי כי הוא ניצב ללוח החזית. במרחב הוא פרוסה ישרה ונטויה שחותכת את הפירמידה ואת הכיס שבתוכה. השטח הצהוב הוא החתך: הטבעת החיצונית היא החומר, והמלבן הפנימי הוא חלל הכיס. אפשר לסובב את אותו גוף במודל של <a href="lecture7.html?item=cut-13">הדף בלימוד המודרך</a> ולהפעיל ״חתך זמני״.</p>
      <div class="hw6-fig">${planeFigure(entry)}</div></section>` : ''}
    ${stages.join('')}${entry.kind === 'cut' ? '' : `<section class="hw6-stage" id="hw6Final"><h3>בדיקה מול הפתרון</h3><p>רק אחרי שסיימתם בדף.</p>
    <button id="hw6Reveal">הצג את השרטוט המושלם</button><div id="hw6Figs" hidden>${figures(entry)}</div></section>`}</div>`;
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
  if ($('#hw6Player')) setPlayer(false);
  if ($('#hw6PartI')) {
    $('#hw6PartP').onclick = () => { setPlayer(false); $('#hw6PartP').setAttribute('aria-pressed', true); $('#hw6PartI').setAttribute('aria-pressed', false); };
    $('#hw6PartI').onclick = () => { setPlayer(true); $('#hw6PartI').setAttribute('aria-pressed', true); $('#hw6PartP').setAttribute('aria-pressed', false); };
  }
  const reveal = $('#hw6Reveal');
  if (reveal) reveal.onclick = () => { $('#hw6Figs').hidden = false; reveal.hidden = true; };
  for (const b of document.querySelectorAll('#hw6Tabs button')) b.setAttribute('aria-pressed', b.dataset.id === id);
  history.replaceState(null, '', `?item=${id}`);
}

const wanted = ITEMS.filter(i => i.kind === 'block' || i.id === 'cut-13');
$('#hw6Tabs').innerHTML = wanted.map(i => `<button data-id="${i.id}">${i.kind === 'cut' ? 'שאלה 1 · פירמידה וחתך A–A' : 'שאלה 2 · ' + i.title}</button>`).join('');
for (const b of document.querySelectorAll('#hw6Tabs button')) b.onclick = () => show(b.dataset.id);
const first = new URLSearchParams(location.search).get('item');
show(wanted.some(i => i.id === first) ? first : 'cut-13');
