import { LAWS, LAW_GROUPS } from '../topics/geometry-laws.mjs?v=0cfa527637';
import { challengeQuiz, CHALLENGES, ruleQuiz } from '../topics/rule-questions.mjs?v=0cfa527637';
import { transferDiagram } from '../topics/transfer-exercises.mjs?v=0cfa527637';
import { diagram, experimentControl } from './rule-model.mjs?v=0cfa527637';
import { experimentViews } from './rule-svg.mjs?v=0cfa527637';

const rows = law => [['החוק', law.definition], ['הרעיון במרחב', law.intuition], ['מתי מותר להשתמש', law.conditions],
  ['דוגמה', law.example], ['מה משתנה כשמשנים תנאי', law.counter], ['טעות נפוצה', law.mistake], ['איך מזהים בתרגיל חדש', law.recognize]];
const resultsKey = 'engineering-graphics-law-progress-v1';
const outcomes = () => {
  try { return JSON.parse(localStorage.getItem(resultsKey)) ?? {}; }
  catch { return {}; }
};
function record(key, correct) {
  const progress = outcomes(), item = progress[key] ?? { correct: 0, wrong: 0 };
  item[correct ? 'correct' : 'wrong']++;
  progress[key] = item;
  try { localStorage.setItem(resultsKey, JSON.stringify(progress)); } catch { /* Local storage may be disabled. */ }
}

export function lawCard(law, reveal = true) {
  return `<div class="stage-law-lead"><strong>${law.title}</strong><br>${law.definition}</div>
    <details class="stage-law"><summary>${reveal ? 'תנאים, ניסוי והעברה לתרגיל הבא' : 'ניסוי בחוק'}</summary>
    ${reveal ? rows(law).filter(([label]) => !['דוגמה', 'טעות נפוצה'].includes(label)).map(([label, info]) =>
      `<p><strong>${label}</strong><br>${info}</p>`).join('') + `<p class="ref">${law.reference}</p>` : ''}
    <button type="button" data-open-law="${law.id}">פתח המחשה תלת־ממדית</button></details>`;
}

export function stageRepair(law) {
  const data = diagram(law, law.alternate);
  return `<div class="rule-repair"><strong>בודקים מה משתנה בניסוי נפרד</strong><p>${law.recognize}</p>
    <div class="rule-views">${experimentViews(data, law, { az: -35, el: 30 })}</div>
    <p class="rule-readout" dir="auto">${data.readout}</p>${quizHTML(ruleQuiz(law, true), 'data-parallel')}</div>`;
}

function quizHTML(quiz, buttonAttr) {
  return `<p class="q">${quiz.q}</p><div class="opts">${quiz.options.map((o, i) =>
    `<button type="button" ${buttonAttr}="${i}">${o.t}</button>`).join('')}</div>`;
}

export function saveStageAnswer(law, correct) {
  record('stage:' + law.id, correct);
}

export function installRuleLab() {
  const dialog = document.createElement('dialog');
  dialog.id = 'ruleLab';
  dialog.className = 'rule-lab';
  dialog.setAttribute('aria-labelledby', 'ruleTitle');
  dialog.innerHTML = `<div class="rule-header"><h2 id="ruleTitle">חוקים וניסויים</h2>
    <button id="closeRules" aria-label="סגור את ספריית החוקים">סגור <span aria-hidden="true">×</span></button></div>
    <div class="rule-nav" role="group" aria-label="מדורי הלימוד">
    <button data-rule-tab="study">ספריית חוקים</button><button data-rule-tab="predict">חיזוי והסבר</button><button data-rule-tab="challenge">אתגר חדש</button></div>
    <div id="ruleContent"></div>`;
  document.body.append(dialog);
  const $ = selector => dialog.querySelector(selector);
  const state = { law: LAWS.coordinates, pane: 'study', value: 0, view: 'top', pose: { az: -35, el: 31 }, level: 0, item: 0,
    solved: false, wrong: false, repair: false, feedback: '', answer: false, context: null };
  const optimizePose = () => { state.pose = { az: -35, el: 31, manual: false }; };
  const restartQuiz = () => { Object.assign(state, { solved: false, wrong: false, repair: false, feedback: '', answer: false }); };
  const setLaw = law => {
    state.law = law; state.value = law.value; state.view = 'top'; optimizePose(); restartQuiz();
  };
  const selector = () => `<label class="rule-select">בחר חוק <select id="lawSelect">${LAW_GROUPS.map(({ category, rules }) =>
    `<optgroup label="${category}">${rules.map(rule => `<option value="${rule.id}" ${state.law === rule ? 'selected' : ''}>${rule.title}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
  const challengeSelect = () => `<label class="rule-select">רמת תרגול <select id="challengeSelect">${CHALLENGES.map((c, i) =>
    `<option value="${i}" ${state.level === i ? 'selected' : ''}>${i + 1} · ${c.title}${outcomes()['challenge:' + i]?.correct ? ' ✓' : ''}</option>`).join('')}</select></label>`;

  function experimentHTML() {
    const law = state.law, [label, min, max, step = 1] = experimentControl(law), onEdge = !!state.context?.edge;
    return `<section class="rule-experiment" aria-label="המחשה ותצוגות תואמות">
      <div class="rule-adjust"><label for="ruleValue">${label}</label><input id="ruleValue" type="range" min="${onEdge ? -100 : min}" max="${max}" step="${step}" value="${state.value}">
      <output id="ruleNumber" for="ruleValue"></output>
      ${law.demo === 'plane' ? '<label>לוח ייחוס <select id="rulePlane"><option value="top">Π₁</option><option value="front">Π₂</option><option value="side">Π₃</option></select></label>' : ''}</div>
      <div class="rule-controls">${onEdge ? '<button data-rule-value="0">הקצה מהתרגיל</button><button data-rule-value="-100">אפס הפרש עומק</button><button data-rule-value="60">הגדל הפרש עומק</button>' :
        `<button data-rule-value="${law.value}">דוגמה</button><button data-rule-value="${law.alternate}">דוגמה נגדית / שינוי תנאי</button>`}
      <button data-rule-pose="space">סיבוב חופשי</button><button data-rule-pose="front">חזית ניצבת</button><button data-rule-pose="top">על ניצב</button><button data-rule-pose="side">צד ניצב</button></div>
      <div id="ruleViews" class="rule-views" tabindex="0" aria-label="גרור לסיבוב תלת־ממדי או השתמש במקשי החצים"></div>
      <p id="ruleReadout" class="rule-readout" aria-live="polite" dir="auto"></p>
      <p class="rule-instruction">גרור את תצוגת התלת־ממד או השתמש במקשי החצים. אותה אות ואותו צבע מסמנים את אותו פרט במבטים.</p></section>`;
  }

  function draw() {
    const host = $('#ruleViews');
    if (!host) return;
    const data = diagram(state.law, state.value, state.view, state.context?.edge);
    host.innerHTML = experimentViews(data, state.law, state.pose);
    $('#ruleReadout').textContent = data.readout;
    $('#ruleNumber').value = state.value;
    $('#ruleValue').value = state.value;
  }

  function activateExperiment() {
    const host = $('#ruleViews');
    if (!host) return;
    let pos = null;
    $('#ruleValue').oninput = e => { state.value = +e.target.value; draw(); };
    const select = $('#rulePlane');
    if (select) { select.value = state.view; select.onchange = () => { state.view = select.value; draw(); }; }
    dialog.querySelectorAll('[data-rule-value]').forEach(b => b.onclick = () => { state.value = +b.dataset.ruleValue; draw(); });
    dialog.querySelectorAll('[data-rule-pose]').forEach(b => b.onclick = () => {
      state.pose = { front: { az: 0, el: 0 }, side: { az: -90, el: 0 }, top: { az: 0, el: 90 } }[b.dataset.rulePose];
      if (state.pose) state.pose.manual = true; else optimizePose();
      draw();
    });
    const rotate = (x, y) => {
      state.pose = { az: state.pose.az + x, el: Math.min(90, Math.max(-90, state.pose.el + y)), manual: true };
      draw();
    };
    host.onpointerdown = e => {
      if (!e.target.closest('[data-rule-view="space"]')) return;
      pos = [e.clientX, e.clientY]; host.setPointerCapture(e.pointerId);
    };
    host.onpointermove = e => {
      if (!pos) return;
      rotate((e.clientX - pos[0]) * .45, (e.clientY - pos[1]) * .45);
      pos = [e.clientX, e.clientY];
    };
    host.onlostpointercapture = () => { pos = null; };
    host.onkeydown = e => {
      const change = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowDown: [0, 6], ArrowUp: [0, -6] }[e.key];
      if (change) { e.stopPropagation(); e.preventDefault(); rotate(...change); }
    };
    draw();
  }

  function render() {
    const { law, pane, level, item, feedback, solved, repair, wrong } = state;
    const challenge = CHALLENGES[level];
    const study = pane === 'study', graded = pane === 'challenge', independent = graded && challenge.answer;
    const quiz = independent || study || !law ? null : graded && !(wrong && !repair)
      ? challengeQuiz(challenge, item, law) : ruleQuiz(law, wrong && !repair);
    const model = graded && challenge.model !== undefined && (!independent || state.answer)
      ? experimentViews(transferDiagram(challenge.model), { demo: 'new-body' }, { az: -45, el: 35.264 }) : '';
    const given = model && !state.answer && !(solved && item + 1 === challenge.tasks.length);
    const explanation = rows(law).map(([title, content]) => `<div><dt>${title}</dt><dd>${content}</dd></div>`).join('');
    const progress = outcomes()['prediction:' + law.id]?.correct;
    for (const b of dialog.querySelectorAll('[data-rule-tab]')) b.setAttribute('aria-pressed', b.dataset.ruleTab === pane);
    $('#ruleContent').innerHTML = `${graded ? challengeSelect() : selector()}
      ${graded ? `<p class="rule-intro">${challenge.scene}</p>${independent ? '' : `<p class="rule-instruction">שאלה ${item + 1} מתוך ${challenge.tasks.length}</p>`}` :
      `<h3>${law.title}</h3>${!study && progress ? '<p class="rule-instruction">חיזוי זה כבר הושלם בדפדפן הזה. אפשר לתרגל שוב.</p>' : ''}`}
      ${state.context?.caption ? `<p class="rule-intro" id="experimentContext"></p>` : ''}
      ${model ? `<div class="rule-views rule-transfer ${given ? 'rule-data-only' : ''}">${model}</div>` : ''}
      ${independent ? `<button id="selfCheck">${state.answer ? 'הסתר פתרון לבדיקה עצמית' : 'סיימתי במחברת · השווה לפתרון'}</button>${state.answer ?
        `<ol class="rule-self-check">${challenge.answer.map(x => `<li>${x}</li>`).join('')}</ol><button id="selfDone">סמן שבדקתי</button>` : ''}` : ''}
      ${quiz && !solved ? quizHTML(quiz, 'data-rule-answer') : ''}
      ${feedback ? `<p role="status" class="fb ${solved ? 'ok' : 'no'}">${feedback}</p>` : ''}
      ${!independent && (study || solved || wrong && !repair) ? experimentHTML() : ''}
      ${study || solved ? `<dl class="rule-explanations">${explanation}</dl><p class="ref">${law.reference}</p>` : ''}
      ${graded && solved ? `<button id="challengeNext">${item + 1 < challenge.tasks.length ? 'החלק הבא' : level < CHALLENGES.length - 1 ? 'לרמה הבאה' : 'סיום'}</button>` : ''}`;
    if (state.context?.caption) $('#experimentContext').textContent = state.context.caption;
    const chooser = $('#lawSelect'); if (chooser) chooser.onchange = () => { state.context = null; setLaw(LAWS[chooser.value]); render(); };
    const levelSelect = $('#challengeSelect'); if (levelSelect) levelSelect.onchange = () => chooseLevel(+levelSelect.value);
    const check = $('#selfCheck'); if (check) check.onclick = () => { state.answer = !state.answer; render(); $('#selfCheck')?.focus(); };
    const complete = $('#selfDone'); if (complete) complete.onclick = () => { record('challenge:' + level, true); state.feedback = 'הבדיקה העצמית סומנה בדפדפן הזה.'; render(); };
    for (const b of dialog.querySelectorAll('[data-rule-answer]')) b.onclick = () => {
      const o = quiz.options[+b.dataset.ruleAnswer];
      record('prediction:' + law.id, o.ok);
      if (!o.ok) { state.wrong = true; state.repair = false; state.value = law.alternate; state.feedback = 'ערוך ניסוי קצר ונסה קודם את השאלה המקבילה.'; }
      else if (wrong && !repair) {
        state.repair = true; state.feedback = 'הצלחת בדוגמה המקבילה. עכשיו חזור לחיזוי המקורי.';
      } else {
        state.solved = true; state.feedback = o.fb;
        state.value = graded ? within(challenge.value, law) : law.value;
        if (graded && item === challenge.tasks.length - 1) record('challenge:' + level, true);
      }
      render(); (dialog.querySelector('[data-rule-answer]') || $('#challengeNext') || $('#closeRules')).focus();
    };
    const next = $('#challengeNext');
    if (next) next.onclick = () => {
      if (item + 1 >= challenge.tasks.length) chooseLevel(level + 1);
      else { state.item++; setLaw(LAWS[challenge.tasks[state.item]]); render(); }
    };
    activateExperiment();
  }

  function within(value, law) {
    const [, min, max, step = 1] = experimentControl(law);
    return Math.round((Math.min(max, Math.max(min, value)) - min) / step) * step + min;
  }
  function chooseLevel(level) {
    state.level = level; state.item = 0;
    setLaw(LAWS[CHALLENGES[level].tasks[0]] ?? LAWS.coordinates);
    render();
  }
  function open(id = 'coordinates', context = null) {
    state.pane = 'study'; state.context = context;
    setLaw(LAWS[id] ?? LAWS.coordinates);
    render();
    if (!dialog.open) dialog.showModal();
  }
  dialog.querySelectorAll('[data-rule-tab]').forEach(b => b.onclick = () => {
    state.pane = b.dataset.ruleTab; state.context = null;
    if (state.pane === 'challenge') chooseLevel(state.level);
    else { restartQuiz(); render(); }
  });
  $('#closeRules').onclick = () => dialog.close();
  document.querySelector('#openRules').onclick = () => open(state.law.id);
  dialog.onclick = e => { if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  } };
  return { open };
}
