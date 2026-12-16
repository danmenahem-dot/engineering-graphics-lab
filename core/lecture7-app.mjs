import { notebookPanel, NB_LABELS } from '../topics/lecture7-notebook.mjs?v=0cfa527637';
import { edgeInfo, firstBlocker, lerp, VIEW_EYE } from './geometry.mjs?v=0cfa527637';
import { createScene } from './scene3d.mjs?v=0cfa527637';
import { lawCard, saveStageAnswer, stageRepair, installRuleLab } from './rule-lab.mjs?v=0cfa527637';
import { LAWS } from '../topics/geometry-laws.mjs?v=0cfa527637';
import { ruleQuiz } from '../topics/rule-questions.mjs?v=0cfa527637';
import { CHAPTER_NOTES, ITEMS, lectureEntry, METHOD, METHOD_CUT, NAMES } from '../topics/lecture7-data.mjs?v=0cfa527637';
import { plateFigure } from './plate-figure.mjs?v=0cfa527637';
import { plane, sectionRings } from '../topics/lecture7-sections.mjs?v=0cfa527637';
import { actualFold, displayedLines, lectureDrawing } from './lecture7-drawing.mjs?v=0cfa527637';

const $ = selector => document.querySelector(selector);
const modes = ['guided', 'practice', 'reason', 'free'];
const cameras = { space: { az: -34, el: 29 }, front: { az: 0, el: 0 }, top: { az: 0, el: 89.9 },
  side: { az: -90, el: 0 }, k: { az: -45, el: 35.264 } };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
const state = {
  section: null, cutIndex: 0, keep: 1, slice: 51, playingFold: 0,
  index: 0, mode: modes.includes(params.get('mode')) ? params.get('mode') : 'guided',
  part: ['iso', 'plate'].includes(params.get('part')) ? params.get('part') : 'projection', alternative: false,
  layers: { faces: true, alpha: .82, parts: true, hidden: true, axes: false, planes: false, guides: true, future: false, labels: true },
  pose: { ...cameras.space, zoom: 1 }, fold: 0, foldFace: false, solved: false, repair: false, feedback: '', choice: null,
};
let entry, model, steps;
const modelRoot = $('#l7Model'), sheet = $('#l7Sheet');
const rules = installRuleLab();
const current = () => steps[state.index];
const studied = () => state.mode === 'guided' || state.solved;
const free = () => state.mode === 'free';
const showAll = () => free() || studied() && current()?.type === 'finish';
const sourceURL = id => `assets/lecture7/${id}.png`;
const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));
const facesCenter = points => [0, 1, 2].map(i => {
  const station = points.map(p => p[i]);
  return (Math.max(...station) + Math.min(...station)) / 2;
});

for (const [slide, title] of [[10, '10 · השלמת שלושה היטלים · תרגיל בית 6, שאלה 2'], [11, '11 · מבט חתך וחתך'], [12, '12 · קו חיתוך וגודל אמיתי'], [13, '13 · תרגיל בית 6, שאלה 1']]) {
  const group = document.createElement('optgroup');
  group.label = title;
  for (const item of ITEMS.filter(row => row.slide === slide)) group.append(new Option(item.title, item.id));
  $('#l7Exercise').append(group);
}
$('#l7Method').onclick = () => $('#l7MethodDialog').showModal();
$('#l7CloseMethod').onclick = () => $('#l7MethodDialog').close();

function selectEntry(id) {
  model?.dispose();
  model = null;
  entry = lectureEntry(id, state.alternative);
  state.notebookPart = 'a';
  if (entry.kind === 'example') state.part = 'projection';
  state.pose = { ...cameras.space, zoom: 1 };
  state.fold = 0; state.foldFace = false;
  state.section = null; state.cutIndex = 0; state.keep = positiveSide(); state.slice = 51;
  if (state.playingFold) cancelAnimationFrame(state.playingFold);
  $('#l7Fold').value = 0;
  $('#l7Exercise').value = entry.id;
  $('#l7SourceImg').src = sourceURL(entry.id);
  $('#l7SourceImg').alt = `השרטוט של ד״ר ולדימיר פופוב, ${entry.title}, הרצאה 7 שקופית ${entry.slide}`;
  $('#l7SourceLink').href = sourceURL(entry.id);
  $('#l7SourceCaption').textContent = `ד״ר ולדימיר פופוב · שקופית ${entry.slide}`;
  $('#l7Given').textContent = entry.given;
  $('#l7Clue').textContent = entry.clue;
  $('#l7Note').textContent = entry.note + (entry.alternatives > 1 ? ' אפשר להשוות לשחזור נוסף תחת ״מודל, פריסה וחתך״.' : '');
  const alternatives = $('#l7Alternatives');
  alternatives.hidden = entry.kind !== 'block';
  $('#l7Compare').hidden = !(entry.alternatives > 1);
  $('#l7Compare').setAttribute('aria-pressed', state.alternative);
  $('#l7Compare').textContent = state.alternative ? 'חזור לשחזור הראשון' : 'השווה לשחזור חלופי';
  $('#l7AlternativeText').textContent = entry.alternatives > 1
    ? `ברשת התחנות יש ${entry.alternatives} שחזורים מחוברים שתואמים לקווים הנתונים. בהמחשה מוצגים שניים מהם. מוחזקים במודל ${entry.currentBranch} תאי חומר, לעומת ${entry.firstBranch} בשחזור הראשון.`
    : 'נמצא שחזור מחובר אחד ברשת התחנות הנתונות. בדיקה זו מניחה פאות מקבילות ללוחות וחלוקות בתחנות הנתונות.';
  $('#l7PlaneToggle').hidden = !entry.seen;
  $('#l7FoldPanel').hidden = !entry.seen || !state.layers.planes;
  $('#l7AlternateCut').hidden = !entry.alternateCut;
  $('#l7AlternateCut').textContent = entry.id === 'fig-4' ? 'מבט B' : 'החלף בין A–A ו־B–B';
  $('#l7ClipFlip').hidden = true;
  $('#l7SliceLabel').hidden = true;
  $('#l7Section').setAttribute('aria-pressed', 'false');
  const cutting = entry.kind === 'cut';
  $('#l7MethodTitle').textContent = cutting ? 'מעקבת A–A לחתך בגודל אמיתי' : 'משרטוט חסר לשרטוט במחברת';
  $('#l7MethodList').innerHTML = (cutting ? METHOD_CUT : METHOD).map(([title, body]) => `<li><strong>${title}</strong><br>${body}</li>`).join('');
  const { solid } = entry;
  try {
    model = createScene(modelRoot, solid, { foldedSheet: true, omitOrigin: true, sections: true,
      mergeFaces: solid.faces.length > 90, center: facesCenter(solid.faces.flatMap(f => f.v)),
      span: Math.max(solid.W, solid.D, solid.H) * 1.7 });
  } catch {
    model = null;
  }
  modelRoot.hidden = !model;
  $('#l7ModelUnavailable').hidden = !!model;
}

function useNotebook() { return entry.id === 'cut-13' && !free() && params.get('view') !== 'model'; }
function updateNotebook(part = 'a') {
  const use = useNotebook(), book = $('#l7CutNotebook'), frame = $('#l7NotebookFrame');
  book.hidden = !use;
  document.body.classList.toggle('l7-book-route', use);
  if (!use) return;
  const practice = ['practice', 'reason'].includes(state.mode);
  const url = `notebook.html?embed=1&part=${part}${practice ? '&mode=practice' : ''}`;
  if (frame.getAttribute('src') !== url) {
    const next = frame.cloneNode(false);
    next.src = url;
    frame.replaceWith(next);
  }
}
function choosePart(part, reset = true) {
  const aux = entry.id === 'cut-13';
  state.part = entry.iso && part === 'iso' ? 'iso' : entry.plate && part === 'plate' && !aux ? 'plate' : 'projection';
  steps = state.part === 'iso' ? entry.iso.steps : state.part === 'plate' ? entry.plate : entry.steps;
  if (aux && part === 'plate') state.notebookPart = 'b';
  $('#l7DrawingTitle').textContent = state.part === 'iso' ? 'פריסה ואיזומטריה' : state.part === 'plate' ? 'החלפת לוחות: בניית הגודל האמיתי' :
    entry.kind === 'block' ? 'ההיטלים שאני משלים' : 'מישור חיתוך וגודל אמיתי';
  for (const button of document.querySelectorAll('[data-l7-part]')) {
    const key = button.dataset.l7Part;
    button.disabled = key === 'iso' && !entry.iso || key === 'plate' && !entry.plate || aux && key === 'plate';
    button.setAttribute('aria-pressed', state.part === key);
  }
  const list = $('#l7Step');
  list.replaceChildren();
  let group;
  for (const [i, step] of steps.entries()) {
    if (group?.label !== step.chapter) { group = document.createElement('optgroup'); group.label = step.chapter; list.append(group); }
    group.append(new Option(`${i + 1} · ${step.title}`, i));
  }
  goto(reset ? 0 : state.index, { persist: reset });
}

function positiveSide() {
  return entry.slide === 12 ? 1 : -1;
}

function activeSection() {
  if (state.section) return state.section;
  if (entry.kind === 'cut' && (free() || studied() && ['cut-stroke', 'true-finish', 'plate-bridge'].includes(current().type))) {
    const section = entry.preview ??= { cut: entry.cut, rings: entry.rings, clipped: false, keep: positiveSide() };
    return section;
  }
  if (entry.kind === 'example' && (free() || studied() && state.index > 0)) {
    return entry.preview ??= { cut: entry.cut, rings: entry.rings, clipped: true, keep: positiveSide() };
  }
  return null;
}

function updateSection() {
  if (!state.section) return;
  const { solid, alternateCut } = entry, goB = state.cutIndex > 0 && alternateCut;
  let next = (goB ? alternateCut : entry.cut) ?? plane([0,0,1],[solid.W/2,solid.D/2,solid.H/2]);
  const visiblePlane = state.section.clipped && !(entry.id === 'fig-4' && goB);
  if (state.slice !== 51 || entry.kind === 'block') {
    const amount = entry.kind === 'block' ? (state.slice / 100 - .5) * solid.H + .001 :
      (state.slice - 51) * Math.max(solid.W, solid.D, solid.H) / 128;
    next = { ...next, origin: next.origin.map((p,i) => p + next.n[i] * amount) };
  }
  state.section = { cut: next, rings: sectionRings(solid, next), clipped: visiblePlane, temporary: true, keep: state.keep,
    viewOnly: entry.id === 'fig-4' && !!goB,
    label: entry.id === 'fig-4' && goB ? 'B · קצה וקדח' : entry.id === 'fig-1' ? (goB ? 'A–A · סכמטי' : 'B–B · סכמטי') : undefined };
}

function controls() {
  $('#l7Prev').disabled = free() || !state.index;
  $('#l7Next').disabled = free() || state.index === steps.length - 1 || !studied();
  $('#l7Step').disabled = free() || !studied();
  $('#l7ActionReplay').disabled = free() || !studied();
  $('#l7Step').value = state.index;
  $('#l7StepCount').textContent = free() ? 'שרטוט מושלם · בחירת קצוות חופשית' : `פעולה ${state.index + 1} מתוך ${steps.length}`;
  for (const b of document.querySelectorAll('[data-l7-mode]')) b.setAttribute('aria-pressed', b.dataset.l7Mode === state.mode);
}

function goto(index, { persist = true } = {}) {
  state.index = clamp(index, 0, steps.length - 1);
  state.solved = false; state.repair = false; state.feedback = ''; state.choice = null;
  if (persist) syncURL();
  render(); draw();
}

function syncURL() {
  const q = new URLSearchParams({ item: entry.id });
  if (state.part !== 'projection') q.set('part', state.part);
  if (params.get('view') === 'model') q.set('view', 'model');
  if (state.mode !== 'guided') q.set('mode', state.mode);
  if (state.index) q.set('step', state.index + 1);
  if (state.alternative) q.set('model', 'alternative');
  history.replaceState(null, '', location.pathname + '?' + q);
}

function quiz(step, law) {
  if (state.mode === 'reason' && ['iso-slope', 'plane-size', 'perpendicular', 'overlap', 'plane-line', 'parallel'].includes(step.law)) {
    return ruleQuiz(law);
  }
  const offset = state.index % 3;
  return { q: step.q, options: step.options.map((t, i) => ({ t, ok: i === 0 }))
    .map((_, i, all) => all[(i + offset) % all.length]) };
}

const TEACH_LABELS = [['see', 'מה אני רואה בנתונים?'], ['sign', 'איזה סימן בשרטוט מעיד על המסקנה?'], ['unknown', 'מה אני עדיין לא יודע?'], ['law', 'איזה חוק מתאים?'],
  ['why', 'למה החוק מתקיים כאן?'], ['draw', 'מה לצייר עכשיו?'], ['check', 'איך בודקים את עצמי?'], ['similar', 'איך אזהה מצב דומה בתרגיל אחר?']];
const teachPanel = t => `<details class="l7-teach" open><summary>שמונה שאלות על הפעולה</summary><dl>${TEACH_LABELS.map(([k, label]) => `<dt>${label}</dt><dd>${t[k]}</dd>`).join('')}</dl></details>`;
const nbPanel = s => { const n = notebookPanel(s); return n ? `<details class="l7-teach" open><summary>מצב מחברת · כלי: ${n.tool}</summary><dl>${NB_LABELS.map(([k, label]) => `<dt>${label}</dt><dd>${n.how[k]}</dd>`).join('')}</dl></details>` : ''; };
let unfoldFrame = 0;
function playUnfold() {
  cancelAnimationFrame(unfoldFrame);
  const start = performance.now();
  const tick = now => {
    const t = reduced ? 1 : clamp((now - start) / 2600, 0, 1);
    sheet.innerHTML = plateFigure(entry, 4, t);
    if (t < 1) unfoldFrame = requestAnimationFrame(tick);
  };
  unfoldFrame = requestAnimationFrame(tick);
}

function render() {
  controls();
  const area = $('#l7Content'), s = current(), law = LAWS[s.law];
  updateNotebook(state.notebookPart ?? 'a');
  if (free()) {
    area.innerHTML = `<p class="l7-chapter">${entry.title}</p><h2 class="l7-active-title">בודקים את השרטוט המושלם</h2>
      <p>${entry.infer}</p><p>בחר קו בשרטוט או לחץ על קצה או פאה במודל. בדוק אילו מבטים שומרים את הקצה ומתי הוא מצטמצם לנקודה.</p>
      <p class="ref">הרצאה 7, שקופית ${entry.slide} · ד״ר ולדימיר פופוב</p>`;
    return;
  }
  const note = CHAPTER_NOTES[s.chapter];
  const head = `<p class="l7-chapter">${s.chapter}</p>${note ? `<p class="l7-known"><strong>כבר הבנו:</strong> ${note[0]} <strong>עדיין צריך למצוא:</strong> ${note[1]}</p>` : ''}<h2 class="l7-active-title">${s.title}</h2>`;
  if (studied()) {
    area.innerHTML = head + (state.solved ? '<p class="fb ok">נכון. הפעולה הנוכחית הוצגה. עבור ל״הבא״ כשתסיים במחברת.</p>' : '') +
      `<p><strong>מה עושים</strong><br>${s.what}</p><p><strong>למה</strong><br>${s.why}</p>
      ${s.teach ? teachPanel(s.teach) : nbPanel(s)}
      ${s.type === 'plate-bridge' ? '<p><button data-goto-plate>עבור ללשונית החלפת לוחות</button></p>' : ''}
      <p class="ref">[מרצה] הרצאה 7, שקופית ${entry.slide}. [השלמה] קווי עזר, שמות נקודות וסדר בנייה.</p>` + lawCard(law);
    if (s.type === 'plate' && state.index === 4) area.insertAdjacentHTML('beforeend', '<p><button id="l7Replay">נגן שוב את הסיבוב</button></p>');
    $('#l7Replay')?.addEventListener('click', playUnfold);
    area.querySelector('[data-goto-plate]')?.addEventListener('click', () => {
      if (entry.id === 'cut-13') location.assign('notebook.html?part=b');
      else { choosePart('plate'); syncURL(); }
    });
    return;
  }
  const task = quiz(s, law);
  area.innerHTML = head + `<p>${s.q !== task.q ? '<strong>חוק לשלב הנוכחי</strong><br>' : ''}${task.q}</p>
    <div class="opts">${task.options.map((o, i) => `<button data-choice="${i}" ${state.repair ? 'disabled' : ''}>${o.t}</button>`).join('')}</div>
    ${state.feedback ? `<p class="fb ${state.repair ? 'no' : 'ok'}" role="status">${state.feedback}</p>` : ''}
    ${state.repair ? stageRepair(law) : '<button id="l7Hint">רמז על הסימן בשרטוט</button>'}`;
  for (const b of area.querySelectorAll('[data-choice]')) b.onclick = () => {
    const option = task.options[+b.dataset.choice];
    saveStageAnswer(law, option.ok);
    state.solved = option.ok; state.repair = !option.ok;
    state.feedback = option.ok ? '' : 'בדוק את התנאי בניסוי המקביל. אחר כך נסה שוב באותו שרטוט.';
    render(); draw();
    (area.querySelector('[data-parallel]') ?? $('#l7Next')).focus({ preventScroll: true });
  };
  for (const b of area.querySelectorAll('[data-parallel]')) b.onclick = () => {
    const correct = ruleQuiz(law, true).options[+b.dataset.parallel].ok;
    state.repair = !correct;
    state.feedback = correct ? 'הצלחת בדוגמה המקבילה. עכשיו חזור לפעולה שבתרגיל.' : law.recognize;
    render();
    (area.querySelector('[data-parallel], [data-choice]:not([disabled])'))?.focus({ preventScroll: true });
  };
  const hint = $('#l7Hint');
  if (hint) hint.onclick = () => {
    state.feedback = s.type === 'diagnose' ? entry.clue : law.recognize;
    render(); $('#l7Hint')?.focus({ preventScroll: true });
  };
}

function lessonState() {
  const step = current();
  const active = studied() && !free() ? step : null;
  const previous = free() ? steps : steps.slice(0, state.index);
  const points = new Map();
  let face;
  if (state.choice?.face !== undefined) face = entry.solid.faces[state.choice.face];
  const savePoint = p => {
    if (!p || !state.layers.labels) return;
    points.set(p.name, p);
  };
  if (!free() && active) {
    for (const p of active.feature ?? []) {
      const isEnd = p.name === active.end?.name;
      const hiddenTargets = active.type === 'diagnose' || ['guide', 'miter-in', 'cut-guide', 'cut-identify'].includes(active.type) && isEnd;
      if (active.type === 'iso-mark') savePoint(p);
      else if (active.type === 'iso-guide' && isEnd) savePoint({ ...p, omit: ['iso'] });
      else savePoint(hiddenTargets ? { ...p, omit: [active.view] } : p);
    }
    if (active.type === 'iso-guide') savePoint({ ...active.end, omit: ['iso'] });
  }
  if (!free() && !active && ['mark','cut-mark','iso-mark','true-mark'].includes(step.type) && state.layers.labels) {
    const heading = step.type === 'iso-mark' ? 'iso' : step.view ?? 'side';
    savePoint({ ...step.end, omit: [heading] });
  }
  if (state.choice?.point) savePoint({ ...state.choice.point });
  if (state.choice?.edge) {
    const e = entry.solid.edges.find(e => e.id === state.choice.edge);
    if (e) for (const [i,p] of [e.a,e.b].entries()) savePoint({ name: i ? 'Q' : 'P', p });
  }
  const section = activeSection();
  const finished = showAll() || studied() && ['finish', 'true-finish', 'plate-bridge'].includes(current()?.type);
  const guideBox = document.querySelector('[data-l7-layer="guides"]');
  if (guideBox) { guideBox.disabled = !finished; if (!finished) guideBox.checked = true; }
  return { active, waiting: active ? null : step, previous, points: [...points.values()], hidden: state.layers.hidden, layers: { ...state.layers, guides: state.layers.guides || !finished },
    iso: state.part === 'iso', outlineAll: showAll(), final: showAll() || active?.type === 'true-finish',
    focus: state.choice?.edge ?? active?.focus, face, choice: state.choice?.point, section, selectable: !!state.choice };
}

function updateModel(frame = lessonState()) {
  if (!model) return;
  const { active, points, section } = frame;
  const sight = active?.sight;
  const blocker = sight ? firstBlocker(entry.solid, lerp(sight.a,sight.b,.5), VIEW_EYE[sight.view]) : null;
  const isolate = !free() && !studied() && state.index === 0;
  const guide = active?.guide;
  const mark = active?.type === 'iso-guide' && guide ? { a: guide.a.p, b: guide.b.p, axis: 'xyz'[guide.axis], q: 1 } : null;
  model.update({ pose: state.pose, side: 'left', layers: { ...state.layers, planes: false, axes: state.part === 'iso',
    faces: state.layers.faces && !isolate }, highlight: frame.focus, faceIndex: state.choice?.face ?? blocker?.index,
    points: points.filter(p => !p.omit?.includes('model')), section: isolate || section?.viewOnly ? null : section, mark,
    detail: isolate, done: isolate ? new Set() : null, k: state.part === 'iso' });
}

function drawFold(frame = lessonState()) {
  if (!state.layers.planes || !entry.seen) return;
  const lines = displayedLines(entry, frame.iso ? [] : frame.previous, frame.iso ? null : frame.active, frame.outlineAll || frame.iso);
  if (!frame.hidden) for (const name of Object.keys(lines)) lines[name] = lines[name].filter(r => r.vis);
  const pose = state.foldFace ? { az: 0, el: 0 } : { az: -22, el: 22 };
  $('#l7FoldDiagram').innerHTML = actualFold(entry, lines, state.fold, frame.points, pose);
  $('#l7FoldAngle').textContent = state.fold + '°';
  $('#l7Fold').value = state.fold;
}

function edgeNote(id) {
  const edge = entry.solid.edges.find(e=>e.id===id);
  if (!edge) return '';
  const info = edgeInfo(entry.solid, edge), measures = ['front','top','side'];
  const keeps = measures.filter(v=>Math.abs(info[v]-info.trueLength)<1e-6).map(v=>NAMES[v]);
  const points = measures.filter(v=>info[v]<1e-6).map(v=>NAMES[v]);
  const length = keeps.length ? `האורך האמיתי נשמר ב־${keeps.join(' ו־')}. הרכיב המאונך לכל לוח כזה קבוע.` :
    'בכל שלושת המבטים יש קיצור. כדי לקרוא אורך אמיתי בונים מבט עזר מקביל לקצה.';
  return `הקצה מסומן במודל ובהיטלים. ${length}${points.length ? ` ב־${points.join(' ו־')} שני קצותיו על אותה קרן ולכן מתקבלת נקודה.` : ''}`;
}

function draw() {
  if (state.part === 'plate') {
    cancelAnimationFrame(unfoldFrame);
    const stage = free() ? entry.plate.length - 1 : state.index;
    sheet.innerHTML = plateFigure(entry, stage, 1);
    if (stage === 4 && !free() && !reduced) playUnfold();
    return;
  }
  const frame = lessonState();
  sheet.innerHTML = lectureDrawing(entry, frame);
  updateModel(frame); drawFold(frame);
  const selected = frame.face ? 'פאה מסומנת. כשכל פינותיה נשארות על קו באחד המבטים, המישור ניצב ללוח הזה ונראה כשפה.' :
    state.choice?.point ? `${state.choice.point.name} מסומנת באותן תחנות בכל המבטים הזמינים.` :
    state.choice?.edge ? edgeNote(state.choice.edge) :
    'לחץ על קצה או פאה במודל, או על קו או נקודה בשרטוט.';
  $('#l7Selection').textContent = selected;
}

$('#l7Prev').onclick = () => goto(state.index - 1);
$('#l7ActionReplay').onclick = () => {
  const items = sheet.querySelectorAll('[data-progress-guide], [data-progress-edge], [data-progress-point]');
  if (!reduced) for (const item of items) item.animate([{ opacity: .08 }, { opacity: 1 }], { duration: 650 });
};
function setNb(on) {
  document.body.classList.toggle('l7-nb', on);
  $('#l7Nb').setAttribute('aria-pressed', on);
  document.querySelector('.l7-nbtools').hidden = !on;
}
$('#l7Nb').onclick = () => setNb(!document.body.classList.contains('l7-nb'));
$('#l7NbBw').onclick = e => { const on = document.body.classList.toggle('l7-bw'); e.currentTarget.setAttribute('aria-pressed', on); };
$('#l7NbFull').onclick = () => { state.mode = 'guided'; state.layers.guides = true; goto(steps.length - 1); draw(); };
$('#l7NbClean').onclick = () => { state.mode = 'guided'; goto(steps.length - 1); state.layers.guides = false; const box = document.querySelector('[data-l7-layer="guides"]'); if (box) box.checked = false; draw(); };
if (params.get('nb') === '1') setNb(true);
$('#l7Next').onclick = () => { if (studied()) { goto(state.index + 1); $('#l7Content button')?.focus({ preventScroll: true }); } };
$('#l7Step').onchange = e => goto(+e.target.value);
$('#l7Exercise').onchange = e => { state.alternative = false; selectEntry(e.target.value); choosePart('projection'); syncURL(); };
$('#l7Compare').onclick = () => { state.alternative = !state.alternative; selectEntry(entry.id); choosePart(state.part); syncURL(); };
for (const b of document.querySelectorAll('[data-l7-part]')) b.onclick = () => choosePart(b.dataset.l7Part);
for (const b of document.querySelectorAll('[data-l7-mode]')) b.onclick = () => { state.mode = b.dataset.l7Mode; goto(state.index); };
for (const b of document.querySelectorAll('[data-l7-camera]')) b.onclick = () => {
  state.pose = { ...cameras[b.dataset.l7Camera], zoom: state.pose.zoom }; updateModel();
};
$('#l7Content').onclick = e => {
  const law = e.target.closest('[data-open-law]')?.dataset.openLaw;
  if (law) rules.open(law);
};
for (const control of document.querySelectorAll('[data-l7-layer]')) control.onchange = () => {
  state.layers[control.dataset.l7Layer] = control.checked;
  $('#l7FoldPanel').hidden = !state.layers.planes || !entry.seen;
  draw();
};
$('#l7Opacity').oninput = e => { state.layers.alpha = +e.target.value / 100; updateModel(); };
$('#l7Zoom').onclick = () => { state.pose.zoom = state.pose.zoom === 1 ? 1.35 : 1; updateModel(); };
$('#l7Section').onclick = () => {
  if (state.section) state.section = null;
  else { state.section = { clipped: true }; state.cutIndex = 0; state.keep = positiveSide(); state.slice = 51; updateSection(); }
  $('#l7Section').setAttribute('aria-pressed', !!state.section);
  $('#l7ClipFlip').hidden = !state.section;
  $('#l7SliceLabel').hidden = !state.section;
  $('#l7Slice').value = state.slice;
  draw();
};
$('#l7Slice').oninput = e => { state.slice = +e.target.value; updateSection(); draw(); };
$('#l7ClipFlip').onclick = () => { state.keep *= -1; updateSection(); draw(); };
$('#l7AlternateCut').onclick = () => {
  state.section = { clipped: true };
  state.cutIndex = 1 - state.cutIndex; state.slice = 51; state.keep = positiveSide(); updateSection();
  $('#l7Section').setAttribute('aria-pressed', true);
  $('#l7ClipFlip').hidden = !state.section.clipped;
  $('#l7SliceLabel').hidden = !state.section.clipped;
  if (entry.id === 'fig-4') {
    state.pose = { ...cameras[state.cutIndex ? 'top' : 'side'], el: state.cutIndex ? -89.9 : 0, zoom: 1 };
    $('#l7AlternateCut').textContent = state.cutIndex ? 'חזור ל־A–A' : 'מבט B';
  }
  draw();
};
$('#l7Fold').oninput = e => {
  if (state.playingFold) cancelAnimationFrame(state.playingFold);
  state.fold = +e.target.value; drawFold();
};
$('#l7FoldCamera').onclick = () => {
  state.foldFace = !state.foldFace;
  $('#l7FoldCamera').textContent = state.foldFace ? 'מבט מרחבי' : 'מבט ניצב לדף';
  drawFold();
};
$('#l7Unfold').onclick = () => {
  if (state.playingFold) cancelAnimationFrame(state.playingFold);
  const a = state.fold, b = a > 45 ? 0 : 90, start = performance.now();
  if (reduced) { state.fold = b; drawFold(); return; }
  const tick = now => {
    const t = clamp((now - start) / 920, 0, 1);
    state.fold = Math.round(a + (b-a)*t*t*(3-2*t)); drawFold();
    state.playingFold = t < 1 ? requestAnimationFrame(tick) : 0;
  };
  state.playingFold = requestAnimationFrame(tick);
};
sheet.addEventListener('click', e => {
  const element = e.target.closest('[data-select-edge], [data-select-point]');
  const { selectEdge, selectPoint } = element?.dataset ?? {};
  const point = selectPoint && lessonState().points.find(p => p.name === selectPoint);
  if (point) state.choice = { point };
  else if (selectEdge) state.choice = { edge: selectEdge };
  else state.choice = null;
  draw();
});
let drag = null;
modelRoot.addEventListener('pointerdown', e => {
  drag = { x:e.clientX, y:e.clientY, moved:0 };
  modelRoot.setPointerCapture(e.pointerId);
});
modelRoot.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
  drag = {x:e.clientX,y:e.clientY,moved:drag.moved+Math.abs(dx)+Math.abs(dy)};
  if (drag.moved > 3) {
    state.pose.az -= dx * .5;
    state.pose.el = clamp(state.pose.el + dy * .5,-89.9,89.9);
    updateModel();
  }
});
modelRoot.addEventListener('pointerup', e => {
  if (drag?.moved < 4 && model && (free() || studied())) {
    const r = modelRoot.getBoundingClientRect(), x = e.clientX-r.left, y = e.clientY-r.top;
    const edge = model.pick(x,y), face = edge ? null : model.pickFace(x,y);
    state.choice = edge ? {edge} : face !== null ? {face} : null;
    draw();
  }
  drag = null;
});
modelRoot.addEventListener('pointercancel', () => { drag = null; });
modelRoot.addEventListener('keydown', e => {
  const delta = { ArrowLeft:[-6,0], ArrowRight:[6,0], ArrowUp:[0,6], ArrowDown:[0,-6] }[e.key];
  if (!delta) return;
  e.preventDefault();
  state.pose.az += delta[0]; state.pose.el = clamp(state.pose.el+delta[1],-89.9,89.9);
  updateModel();
});
new ResizeObserver(() => updateModel()).observe(modelRoot);

state.alternative = params.get('model') === 'alternative';
selectEntry(params.get('item'));
state.index = (Number.parseInt(params.get('step'),10) || 1) - 1;
choosePart(state.part, false);
