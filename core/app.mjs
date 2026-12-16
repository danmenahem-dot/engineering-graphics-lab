// מצבי הלימוד והדגשה משותפת בין המודל, ההיטלים ואיזומטריה.
import * as G from './geometry.mjs?v=0cfa527637';
import { sheetSVG, ltr, AXIS_COLOR } from './drawing.mjs?v=0cfa527637';
import { createScene } from './scene3d.mjs?v=0cfa527637';
import { construction, stepDuration, ease, clamp, TR } from './timeline.mjs?v=0cfa527637';
import { fields, refHTML } from './teaching.mjs?v=0cfa527637';
import { getProjectionLines, projectionSVG } from './projection-sheet.mjs?v=0cfa527637';
import { actionPlan, lawForStep } from './lesson-actions.mjs?v=0cfa527637';
import { installRuleLab, lawCard, saveStageAnswer, stageRepair } from './rule-lab.mjs?v=0cfa527637';
import { ruleQuiz, stagePrediction } from '../topics/rule-questions.mjs?v=0cfa527637';

export function startLab(topic, part) {
  const { solid, PART_NAMES } = topic, P = G.projector(solid);
  const projections = part === 'projections', overview = projections ? topic.PROJECTIONS : topic.STEPS;
  const plan = actionPlan(topic, projections), q = new URLSearchParams(location.search);
  const legacyReference = q.has('step') && (Number.isInteger(Number(q.get('step'))) ||
    overview.some(s => s.id === q.get('step') && s.detail?.actions));
  let shortPace = q.get('pace') === 'overview' || q.get('pace') !== 'actions' && legacyReference;
  let STEPS = shortPace ? overview : plan.steps;
  const rules = installRuleLab();
  const $ = s => document.querySelector(s);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = createScene($('#view3d'), solid), sheet = $('#sheet');
  const st = {
    mode: 'guided', index: 0, t: 0, playing: false, speed: 1, side: 'left', highlight: null, pinned: null,
    pose: { ...STEPS[0].cam, zoom: 1 }, poseFrom: null, poseT: 1, userPose: false,
    layers: { faces: true, alpha: 0.72, parts: true, hidden: true, axes: true, planes: false, guides: true, labels: true, future: true, allGuides: false },
    pr: { j: 0, stage: 'view', hint: 0, done: false, feedback: '', ok: null, target: null, removed: null },
  };
  const step = () => STEPS[st.index];
  const free = () => st.mode === 'free';
  const quizMode = () => st.mode === 'practice' || st.mode === 'reason';
  const activeLaw = () => lawForStep(step(), projections, solid);
  const drillLocked = () => (step().detail || st.mode === 'reason') && quizMode() &&
    (!st.pr.done || st.t < stepDuration(step()) - 1e-6);
  const picker = $('#stepPicker');

  // ---------- ציור ----------
  function frame() {
    const c = construction(STEPS, st.index, st.t), pr = st.pr, practice = quizMode();
    const transfer = practice ? step().transfers[pr.j] : null;
    const done = free() || projections ? null : new Set(c.doneEdges.concat(c.q >= 1 ? c.drawing : []));
    const detail = !free() && c.step.detail;
    const revealed = !practice || pr.done;
    const waiting = detail && !revealed;
    const points = projections ? step().projection.points : step().points ?? topic.isoPoints?.[step().id] ?? [];
    const showPoints = !free() && (!practice || pr.done || st.playing || pr.hint >= 3);
    let mark = null;
    if (!free() && c.current && c.current.phase === 'mark' && (!practice || st.playing)) mark = { a: c.current.to[0], b: c.current.to[1], axis: G.signedAxis(solid, 'left', ...c.current.to)[1], q: ease((c.current.u - 0.72) / 0.2) };
    const actionPoints = detail && projections ? points : detail?.actions
      ? [...new Map((revealed ? detail.actions : detail.actions.filter(a => a.transfer).slice(0, pr.j + 1))
          .flatMap((a, i, list) => [a.start, (revealed || i < list.length - 1 || !a.transfer) && a.target]).filter(Boolean).map(q => [q.name, q])).values()]
      : detail
      ? [detail.start, !detail.guideOnly && ((revealed && (!detail.pointOnly || st.t >= 1.8)) || detail.edge) && detail.target,
          revealed && detail.split].filter(Boolean) : showPoints ? points : [];
    const actionEdges = detail && revealed ? detail.focus ?? (c.q > 0 && detail.edge ? [detail.edge] : []) : [];
    const headPart = !!topic.HEAD_ACTIONS && !projections && detail?.chapter &&
      topic.HEAD_ACTIONS.some(s => s.id === c.step.id)
      ? /כיס|נראות/.test(detail.chapter) ? ['cap', 'pocket'] : ['cap'] : null;
    scene.update({ pose: st.pose, side: st.side, layers: st.layers, highlight: st.highlight, done, now: free() || waiting ? [] : c.drawing, q: c.q, mark, k: topic.hasK && (free() || ['given', 'k2', 'k1', 'system'].includes(step().id)), points: actionPoints, detail: !!detail, focusEdges: actionEdges, focusParts: headPart });
    const viewState = {
      index: st.index, t: st.t, side: st.side, highlight: st.highlight, layers: st.layers, free: free(),
      points: actionPoints, hasK: topic.hasK, detail, revealed, isoVisibility: shortPace ? topic.isoVisibility : plan.isoVisibility,
      practice: practice ? { transfer, source: pr.hint >= 2 && !pr.done, target: pr.hint >= 3 && !pr.done, animating: st.playing, hint: pr.hint, done: pr.done } : null,
    };
    sheet.innerHTML = projections ? projectionSVG(topic, { ...viewState, steps: STEPS }) : sheetSVG(solid, STEPS, viewState);
    $('#scrub').value = Math.round(st.t / stepDuration(step()) * 1000);
  }
  let raf = 0, last = 0;
  function tick(now) {
    raf = 0; const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (st.playing) {
      const end = st.pr.target ?? stepDuration(step());
      st.t = Math.min(end, st.t + dt * st.speed);
      if (st.t >= end - 1e-6) { st.playing = false; st.pr.target = null; updatePlay(); if (quizMode()) renderPanel(); }
    }
    if (st.poseT < 1) {
      st.poseT = Math.min(1, st.poseT + dt / 1.1); const k = ease(st.poseT), a = st.poseFrom, b = st.poseTo;
      const daz = ((b.az - a.az + 540) % 360) - 180;
      st.pose = { az: a.az + daz * k, el: a.el + (b.el - a.el) * k, zoom: a.zoom + ((b.zoom || 1) - a.zoom) * k };
    }
    frame(); if (st.playing || st.poseT < 1) schedule();
  }
  function schedule() { if (!raf) { if (!st.playing && st.poseT >= 1) last = performance.now(); raf = requestAnimationFrame(tick); } }
  function redraw() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function moveCamera(to) {
    if (reduced) { st.pose = { zoom: 1, ...to }; return redraw(); }
    st.poseFrom = { zoom: 1, ...st.pose }; st.poseTo = { zoom: 1, ...to }; st.poseT = 0; redraw();
  }
  function play(on) {
    if (on && quizMode() && !st.pr.done) return;
    if (on && st.t >= stepDuration(step()) - 1e-6) st.t = 0;
    st.playing = on; updatePlay(); redraw();
  }
  function updatePlay() {
    const b = $('#play');
    b.textContent = st.playing ? '❚❚ עצור' : '▶ הפעל';
    b.setAttribute('aria-pressed', st.playing);
    b.disabled = free() || (quizMode() && !st.pr.done);
    $('#replayStep').disabled = free() || (quizMode() && !st.pr.done);
    $('#next').disabled = st.index === STEPS.length - 1 || !!drillLocked();
    $('#scrub').disabled = !!drillLocked();
    picker.disabled = !!drillLocked();
  }

  function goStep(i) {
    st.index = clamp(i, 0, STEPS.length - 1); st.t = 0; st.highlight = st.pinned = null; st.userPose = false;
    $('#edgeInfo').textContent = '';
    $('#edgeSelect').value = '';
    document.body.dataset.detail = !!step().detail && !free();
    st.pr = { j: 0, stage: 'view', hint: 0, done: false, feedback: '', ok: null, target: null, removed: null };
    st.playing = st.mode === 'guided' && !reduced; if (st.mode === 'guided' && reduced) st.t = stepDuration(step());
    const cam = step().cam;
    moveCamera(['k2', 'k1'].includes(step().id) ? { ...cam, zoom: 0.68 } : cam);
    $('#panelBody').scrollTop = 0;
    renderPanel(); updatePlay();
  }
  function setMode(m) {
    if (m === 'reason' && shortPace || m === 'practice' && shortPace && q.get('pace') !== 'overview') {
      setPace(false, false);
    }
    st.mode = m; st.side = 'left'; document.body.dataset.mode = m;
    $('#pace').disabled = m === 'reason' || m === 'practice';
    for (const b of document.querySelectorAll('[data-mode-btn]')) b.setAttribute('aria-pressed', b.dataset.modeBtn === m);
    goStep(st.index); if (m === 'free') { st.playing = false; moveCamera({ az: -35, el: 28 }); }
  }

  function setPace(brief, revisit = true) {
    shortPace = brief;
    const prev = step();
    STEPS = shortPace ? overview : plan.steps;
    const match = shortPace ? prev.parent || prev.id : prev.id;
    let index = STEPS.findIndex(s => s.id === match);
    if (index < 0) index = STEPS.findIndex(s => s.parent === match);
    if (index < 0) index = 0;
    st.index = index;
    $('#pace').value = brief ? 'overview' : 'actions';
    document.body.dataset.pace = $('#pace').value;
    buildPicker();
    if (revisit) goStep(index);
  }

  // ---------- לוח הצד ----------
  const route = (s, reveal) => {
    const d = s.detail;
    if (!d) return '';
    if (d.actions) {
      const done = reveal ? d.actions.length : d.actions.filter(a => a.transfer).length && st.pr.j;
      return `<p class="chapter-name">${d.chapter}</p><ol class="action-list">${d.actions.map((a, i) => `<li>${ltr(a.start.name + (i < done || reveal ? ' → ' + a.target.name : ' → ?'))}${(i < done || reveal) && a.along ? ` <span class="along">${ltr(a.along)}</span>` : ''}${reveal && a.kind ? ` <span class="along">${a.kind}</span>` : ''}</li>`).join('')}</ol>`;
    }
    const rows = [
      ['נקודת התחלה', d.start?.name], ['כיוון ההעברה', reveal && d.along],
      ['נקודת יעד', (reveal || d.edge || s.projection?.line) && d.target?.name],
      [topic.hasK && !projections ? 'נראות לפי K' : 'נראות במבט', reveal && d.kind],
    ];
    return `<p class="chapter-name">${d.chapter}</p>${d.start ? `<dl class="action-route">${rows.filter(([, value]) => value)
      .map(([label, value]) => `<div><dt>${label}</dt><dd>${ltr(value)}</dd></div>`).join('')}</dl>` : ''}`;
  };
  function renderPanel() {
    const el = $('#panelBody'), s = step();
    $('#count').textContent = free() ? 'חקירה חופשית' : `שלב ${st.index + 1} מתוך ${STEPS.length}`;
    $('#stepTitle').textContent = free() ? 'חוקרים את הגוף' : s.title;
    for (const [i, d] of [...$('#dots').children].entries()) { d.className = i < st.index ? 'done' : i === st.index ? 'now' : ''; d.setAttribute('aria-current', i === st.index ? 'step' : 'false'); }
    $('#prev').disabled = st.index === 0;
    picker.value = st.index;
    if (st.mode === 'guided') el.innerHTML = route(s, true) + lawCard(activeLaw()) + fields(s) + refHTML(s.ref);
    else if (free()) {
      const sys = G.axisSystem(solid, st.side);
      el.innerHTML = `<fieldset class="seg"><legend>מאיפה מסתכלים (K)</legend>
        <button data-side="left" aria-pressed="${st.side === 'left'}">משמאל${topic.hasK ? ' (התרגיל)' : ''}</button><button data-side="right" aria-pressed="${st.side === 'right'}">מימין</button></fieldset>
        <p><b>${sys.name}</b>: ${ltr('+x')} ${st.side === 'left' ? 'שמאלה' : 'ימינה'}, ${ltr('+y')} קדימה, ${ltr('+z')} למעלה. מהראשית הקרובה לעין הגוף נמשך ב־${ltr('−x')}, ${ltr('−y')}, ${ltr('+z')}.</p>
        <p class="ref"><b>מרצה: הרצאה 5, שקופית 16</b><br>${topic.hasK ? st.side === 'right' ? '<span class="extra">השלמה:</span> בתרגיל K בא משמאל. המבט מימין הוא ניסוי להשוואה, וגם בו K₁ ו־K₂ משתנים יחד, כי הם שני היטלים של אותו כיוון.' : 'K₁ ו־K₂ הם שני היטלים של אותו כיוון, ולכן הם משתנים יחד.' : 'כיוון שנבחר בהמחשה לפי האיזומטריה הנתונה.'}</p>
        ${projections ? '<p class="hint">בדף הפרוס Π₃ נשאר מבט משמאל. הסיבוב משפיע על המודל התלת־ממדי בלבד.</p>' : ''}
        <p class="hint">העבר את העכבר על קו בשרטוט או במודל כדי לראות אותו בכל המבטים.</p>`;
      for (const b of el.querySelectorAll('[data-side]')) b.onclick = () => { st.side = b.dataset.side; moveCamera({ az: st.side === 'left' ? -45 : 45, el: 35.26 }); renderPanel(); };
    } else renderPractice(el);
  }
  // ---------- תרגול ----------
  const validViews = t => ['front', 'top'].filter(v => Math.abs(G.dist(P[v](t.from[0]), P[v](t.from[1])) - G.dist(...t.from)) < 1e-6);
  function question() {
    const s = step(), pr = st.pr;
    if (st.mode === 'reason') return stagePrediction(s, activeLaw(), solid);
    if (!s.transfers.length) return s.quiz ? { q: s.quiz.q, options: s.quiz.options.map(([t, ok, fb]) => ({ t, ok, fb })) } : ruleQuiz(activeLaw());
    const t = s.transfers[pr.j], ax = G.signedAxis(solid, 'left', ...t.to);
    if (pr.stage === 'view') { const v = validViews(t); return { q: `${t.label}: מאיזה מבט לוקחים את המרחק?`, options: [['front', 'Π₂ (חזית)'], ['top', 'Π₁ (על)']].map(([id, name]) => ({ t: name, ok: v.includes(id), fb: v.includes(id) ? (v.length > 1 ? 'נכון. את המידה הזו אפשר לקרוא בשני המבטים.' : 'נכון.') : (ax[1] === 'y' ? 'ב־Π₂ אין עומק: הוא מתקצר לנקודה.' : 'ב־Π₁ אין גובה: הוא מתקצר לנקודה.') })) }; }
    const signs = s.detail ? ['−x', '+x', '−y', '+y', '+z', '−z'] : ['−x', '+x', '−y', '+y', '+z'];
    return { q: `${t.label}: לאורך איזה כיוון מסמנים?`, options: signs.map(a => ({ t: ltr(a), ok: a === ax, fb: a === ax ? 'נכון.' : a[1] === ax[1] ? 'הציר נכון, הסימן הפוך. ‎+x שמאלה, ‎+y קדימה אל העין, ‎+z למעלה. לאן נמשך הקטע מנקודת ההתחלה?' : 'x הוא רוחב, y עומק, z גובה. איזו מהמידות היא זו?' })) };
  }
  function advancePractice(revealed) {
    const s = step(), pr = st.pr;
    if (!s.transfers.length || st.mode === 'reason') { pr.done = true; st.t = 0; st.playing = true; pr.feedback += revealed ? ' (נחשף)' : ''; }
    else {
      const end = (pr.j + 1) * TR; st.t = pr.j * TR; st.playing = true;
      if (pr.j < s.transfers.length - 1) { pr.target = end; pr.j++; pr.stage = 'view'; pr.hint = 0; pr.removed = null; }
      else { pr.done = true; pr.target = null; }
    }
    if (reduced) { st.t = pr.target ?? (pr.done ? stepDuration(s) : st.t + TR); pr.target = null; st.playing = false; }
    updatePlay(); redraw();
  }
  function renderPractice(el) {
    const s = step(), pr = st.pr, q = question();
    if (!q) { pr.done = true; el.innerHTML = `<p>${s.what}</p><p>בשלב הזה אין שאלה. עבור לשלב הבא.</p>` + refHTML(s.ref); updatePlay(); return; }
    const busy = st.playing && !pr.done;
    const reason = st.mode === 'reason', law = activeLaw(), repair = reason && pr.ok === false && !pr.repaired;
    const practiceHint = reason ? '' : `<button id="hintBtn" ${busy ? 'disabled' : ''}>${['רמז 1: שאלת כיוון', 'רמז 2: הסימן בשרטוט', 'רמז 3: הצעד על נקודה אחת', 'רמז 4: הדגמה', 'הודגם'][pr.hint]}</button>
       <ol class="hints">${[s.hints?.[0], s.hints?.[1] && s.hints[1] + (s.transfers.length ? ' (קטע המקור מודגש בצהוב)' : ''), s.transfers.length ? 'העיגול המקווקו באיזומטריה מסמן את נקודת ההתחלה.' : projections && s.projection.points.length ? 'קווי העזר הראשונים מסומנים ואפשרות שגויה אחת הוסרה.' : 'אפשרות שגויה אחת הוסרה.'].slice(0, pr.hint).map(h => `<li>${h}</li>`).join('')}</ol>`;
    el.innerHTML = route(s, pr.done) + (pr.done ? `<p class="fb ok">${pr.feedback || 'השלב הושלם.'}</p><h3>כך זה נעשה</h3>${fields(s)}${refHTML(s.ref)}${lawCard(law)}` :
      `<p class="task">${s.title}${s.transfers.length ? ` · מידה ${pr.j + 1} מתוך ${s.transfers.length}` : ''}</p><p class="q" id="q">${q.q}</p>
       <div class="opts" role="group" aria-labelledby="q">${q.options.map((o, i) => `<button data-opt="${i}" ${busy || repair || pr.removed === i ? 'disabled' : ''}>${o.t}</button>`).join('')}</div>
       <p class="fb ${pr.ok === false ? 'no' : 'ok'}" role="status">${pr.feedback}</p>
       ${practiceHint}${repair ? stageRepair(law) : ''}`);
    for (const b of el.querySelectorAll('[data-opt]')) b.onclick = () => {
      const o = q.options[+b.dataset.opt]; pr.ok = o.ok; pr.feedback = o.fb;
      if (reason) { saveStageAnswer(law, o.ok); if (!o.ok) pr.repaired = false; }
      if (o.ok) { if (!reason && s.transfers.length && pr.stage === 'view') { pr.stage = 'axis'; pr.removed = null; } else advancePractice(false); }
      renderPanel(); redraw(); (el.querySelector('[data-parallel], [data-opt]:not([disabled])') ?? $('#next'))?.focus();
    };
    for (const b of el.querySelectorAll('[data-parallel]')) b.onclick = () => {
      const option = ruleQuiz(law, true).options[+b.dataset.parallel];
      if (option.ok) { pr.repaired = true; pr.feedback = 'הצלחת בדוגמה הנפרדת. עכשיו חזור לשאלה המקורית.'; }
      else pr.feedback = 'נסה שוב בדוגמה הנפרדת. ' + law.recognize;
      renderPanel(); redraw();
      el.querySelector(option.ok ? '[data-opt]' : '[data-parallel]')?.focus();
    };
    const hb = el.querySelector('#hintBtn');
    if (hb) hb.onclick = () => {
      pr.hint = Math.min(4, pr.hint + 1);
      if (pr.hint === 3 && !s.transfers.length) pr.removed = q.options.findIndex(o => !o.ok);
      if (pr.hint === 4) { const o = q.options.find(x => x.ok); pr.ok = true; pr.feedback = `התשובה: ${o.t}. ${o.fb}`; if (s.transfers.length && pr.stage === 'view') pr.stage = 'axis'; advancePractice(true); }
      renderPanel(); redraw();
    };
    updatePlay();
  }
  // ---------- הדגשה משותפת ----------
  function setHighlight(id) {
    // הדגשה במעבר עכבר פועלת בכל המצבים ובכל השלבים, כולל בנייה מודרכת ותרגול (בקשת המשתמש)
    if (st.highlight === id) return; st.highlight = id;
    const box = $('#edgeInfo');
    if (!id) box.textContent = '';
    else {
      const e = solid.edges.find(x => x.id === id), i = G.edgeInfo(solid, e, st.side), n = v => v.toFixed(1);
      box.textContent = i.axis ? `קצה ב${PART_NAMES[e.part]}: מקביל לציר ${i.axis}. אורך אמיתי ${n(i.trueLength)}, ובאיזומטריה ${n(i.iso)}. ב־Π₂: ${i.front < 0.01 ? 'נקודה' : n(i.front)}, ב־Π₁: ${i.top < 0.01 ? 'נקודה' : n(i.top)}.`
        : `קצה ב${PART_NAMES[e.part]}: נטוי. אורך אמיתי ${n(i.trueLength)}, ב־Π₂ ${n(i.front)}, ב־Π₁ ${n(i.top)}, באיזומטריה ${n(i.iso)}. לכן בונים אותו מנקודות הקצה.`;
      if (projections) {
        const lines = getProjectionLines(solid);
        const statuses = [['front', 'Π₂'], ['top', 'Π₁'], ['side', 'Π₃']].map(([view, name]) => {
          const segments = lines[view].filter(segment => segment.id === id);
          const visible = segments.some(segment => segment.vis);
          const hidden = segments.some(segment => !segment.vis);
          const reason = !segments.length ? 'מתקצר לנקודה' : visible && hidden ? 'פאה מסתירה חלק מהקצה' : visible
            ? 'הקרן מגיעה לקצה' : 'פאה נמצאת לפני הקצה';
          return `${name} — ${reason}`;
        });
        box.textContent = `קצה ב${PART_NAMES[e.part]}. ${statuses.join(' · ')}.`;
      }
      const trueViews = [['Π₁', i.top], ['Π₂', i.front], ['Π₃', i.side]]
        .filter(([, x]) => Math.abs(x - i.trueLength) < 1e-6).map(([view]) => view);
      box.textContent += trueViews.length ? ` אורך אמיתי ב־${trueViews.join(' ו־')}: הרכיב המאונך לכל לוח כזה קבוע.` :
        ' האורך האמיתי דורש בנייה מרכיבים או מבט עזר המקביל לקצה, אם מבקשים לקרוא אותו בהיטל.';
      const selected = solid.edges.find(edge => edge.id === st.pinned);
      if (selected) {
        const b = document.createElement('button');
        b.textContent = 'ניסוי על קצה זה'; b.type = 'button'; b.className = 'edge-experiment';
        b.onclick = () => {
          let diff = G.sub(selected.b, selected.a);
          if (diff[1] < 0) diff = G.mul(diff, -1);
          const factor = 47 / Math.max(...diff.map(Math.abs));
          rules.open('parallel', { edge: { delta: G.mul(diff, factor) },
            caption: `קצה ${selected.id} · עותק יחסי של כיוון הקצה. הזזת B משנה עומק בלבד. התרשים יראה אם ומתי החזית שומרת את האורך האמיתי.` });
        };
        box.append(' ', b);
      }
    }
    redraw();
  }
  sheet.addEventListener('pointermove', e => setHighlight(e.target.dataset?.edge || st.pinned));
  sheet.addEventListener('pointerleave', () => setHighlight(st.pinned));
  sheet.addEventListener('click', e => { st.pinned = e.target.dataset?.edge || null; st.highlight = null; setHighlight(st.pinned); if (!st.pinned) $('#edgeInfo').textContent = ''; });
  const v3 = $('#view3d'); let drag = null, moved = 0;
  v3.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; drag = [e.clientX, e.clientY]; moved = 0; v3.setPointerCapture(e.pointerId); });
  v3.addEventListener('pointermove', e => {
    const r = v3.getBoundingClientRect();
    if (!drag) { if (!e.target.closest('button')) setHighlight(scene.pick(e.clientX - r.left, e.clientY - r.top) || st.pinned); return; }
    const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; moved += Math.abs(dx) + Math.abs(dy); drag = [e.clientX, e.clientY];
    st.poseT = 1; st.userPose = true; st.pose = { ...st.pose, az: st.pose.az - dx * 0.4, el: clamp(st.pose.el + dy * 0.4, -89, 89) }; redraw();
  });
  v3.addEventListener('pointerup', () => {
    if (drag && moved < 4) { st.pinned = st.highlight; st.highlight = null; setHighlight(st.pinned); }
    drag = null;
  });
  v3.addEventListener('pointercancel', () => (drag = null));
  v3.addEventListener('wheel', e => { e.preventDefault(); st.poseT = 1; st.pose = { ...st.pose, zoom: clamp((st.pose.zoom || 1) * (e.deltaY > 0 ? 0.92 : 1.08), 0.6, 2.4) }; redraw(); }, { passive: false });
  v3.addEventListener('keydown', e => {
    const m = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key]; if (!m) return;
    e.preventDefault(); e.stopPropagation(); st.poseT = 1; st.pose = { ...st.pose, az: st.pose.az + m[0], el: clamp(st.pose.el + m[1], -89, 89) }; redraw();
  });
  const VIEWS = { free: { az: -35, el: 28 }, front: { az: 0, el: 0 }, top: { az: 0, el: 89.9 }, side: { az: -90, el: 0 } };
  for (const b of document.querySelectorAll('[data-view]')) b.onclick = () => moveCamera(b.dataset.view === 'k' ? { az: st.side === 'left' ? -45 : 45, el: 35.26 } : VIEWS[b.dataset.view]);
  // ---------- פקדים ----------
  for (const b of document.querySelectorAll('[data-zoom]')) b.onclick = () => { st.poseT = 1; st.pose = { ...st.pose, zoom: clamp((st.pose.zoom || 1) * +b.dataset.zoom, 0.6, 2.4) }; redraw(); };
  const sel = $('#edgeSelect');
  for (const e of solid.edges) { const i = G.edgeInfo(solid, e), o = document.createElement('option'); o.value = e.id; o.textContent = `${e.id} · ${PART_NAMES[e.part]} · ${i.axis ? 'מקביל ל־' + i.axis : 'נטוי'}`; sel.append(o); }
  sel.onchange = () => { st.pinned = sel.value || null; st.highlight = null; setHighlight(st.pinned); if (!st.pinned) $('#edgeInfo').textContent = ''; };
  function buildPicker() {
    picker.replaceChildren(); $('#dots').replaceChildren();
    const detailed = STEPS.some(s => s.detail);
    $('#stepPickerLabel').hidden = !detailed;
    let group;
    for (const [i, s] of STEPS.entries()) {
      if (!detailed) {
        const b = document.createElement('button');
        b.title = s.title; b.setAttribute('aria-label', `שלב ${i + 1}: ${s.title}`);
        b.onclick = () => { if (!drillLocked()) goStep(i); }; $('#dots').append(b);
        continue;
      }
      const chapter = s.detail?.chapter ?? (s.id === 'check' ? 'שרטוט סופי' : 'גוף תחתון וצירים');
      if (group?.label !== chapter) { group = document.createElement('optgroup'); group.label = chapter; picker.append(group); }
      group.append(new Option(`${i + 1} · ${s.title}`, i));
    }
  }
  picker.onchange = () => { if (!drillLocked()) goStep(+picker.value); };
  $('#pace').onchange = e => setPace(e.target.value === 'overview');
  $('#panelBody').addEventListener('click', e => {
    const id = e.target.closest('[data-open-law]')?.dataset.openLaw;
    if (id) rules.open(id);
  });
  $('#prev').onclick = () => goStep(st.index - 1);
  $('#next').onclick = () => { if (!drillLocked()) goStep(st.index + 1); };
  $('#play').onclick = () => play(!st.playing);
  $('#replayStep').onclick = () => {
    if (free() || (quizMode() && !st.pr.done)) return;
    st.t = reduced ? stepDuration(step()) : 0;
    st.pr.target = null;
    play(!reduced);
  };
  $('#scrub').oninput = e => { if (!drillLocked()) { st.playing = false; st.t = e.target.value / 1000 * stepDuration(step()); updatePlay(); redraw(); } };
  for (const b of document.querySelectorAll('[data-speed]')) b.onclick = () => { st.speed = +b.dataset.speed; for (const x of document.querySelectorAll('[data-speed]')) x.setAttribute('aria-pressed', x === b); };
  for (const b of document.querySelectorAll('[data-mode-btn]')) b.onclick = () => setMode(b.dataset.modeBtn);
  for (const c of document.querySelectorAll('[data-layer]')) { c.checked = st.layers[c.dataset.layer]; c.onchange = () => { st.layers[c.dataset.layer] = c.checked; redraw(); }; }
  $('#alpha').oninput = e => { st.layers.alpha = e.target.value / 100; redraw(); };
  const fsBtn = $('#full');
  fsBtn.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { fsBtn.textContent = 'מסך מלא אינו זמין כאן'; });
  document.addEventListener('fullscreenchange', () => { fsBtn.textContent = document.fullscreenElement ? 'צא ממסך מלא' : 'מסך מלא'; });
  document.addEventListener('keydown', e => {
    if (document.querySelector('#ruleLab').open || e.target.closest('input,select,details') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowLeft' && !free() && !drillLocked()) goStep(st.index + 1);
    else if (e.key === 'ArrowRight' && !free()) goStep(st.index - 1);
    else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); if (!free()) play(!st.playing); }
    else if (e.code === 'KeyF') fsBtn.click();
  });
  new ResizeObserver(redraw).observe(v3);
  window.__lab = { state: () => JSON.parse(JSON.stringify(st)), get steps() { return STEPS.map(s => ({ id: s.id, n: s.transfers.length })); },
    goStep, setMode, duration: () => stepDuration(step()), finish: () => { st.t = st.pr.target ?? stepDuration(step()); st.pr.target = null; st.playing = false; st.poseT = 1; st.pose = { zoom: 1, ...(st.poseTo || st.pose) }; renderPanel(); updatePlay(); frame(); }, answer: () => question()?.options.findIndex(o => o.ok) };
  if (['guided', 'free', 'practice', 'reason'].includes(q.get('mode'))) st.mode = q.get('mode');
  setPace(shortPace, false);
  const exactStep = STEPS.findIndex(s => s.id === q.get('step'));
  const namedStep = exactStep >= 0 ? exactStep : STEPS.findIndex(s => s.parent === q.get('step'));
  st.index = namedStep >= 0 ? namedStep : clamp((Number.parseInt(q.get('step'), 10) || 1) - 1, 0, STEPS.length - 1);
  setMode(st.mode);
  if (q.has('law')) rules.open(q.get('law'));
}
