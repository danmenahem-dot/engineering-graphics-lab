import { dist, kEye, projector, signedAxis } from './geometry.mjs?v=0cfa527637';
import { HEAD_GROUPS } from '../topics/isometry-k/stepped-head-groups.mjs?v=0cfa527637';
import { edgeRuns, projectionStrokes } from '../topics/isometry-k/bracket-walkthrough.mjs?v=0cfa527637';
import { LAWS } from '../topics/geometry-laws.mjs?v=0cfa527637';
import { isoStage, question, SOURCES, stage, T } from '../topics/lesson-data.mjs?v=0cfa527637';

const key = p => p.map(x => Math.round(x * 1e6)).join(',');
const components = (a, b) => [0, 1, 2].filter(i => Math.abs(b[i] - a[i]) > 1e-6);
const axisNames = ['רוחב', 'עומק', 'גובה'];
const guides = { '−x': 'ימינה ולמעלה ב־30°', '+x': 'שמאלה ולמטה במקביל ל־x',
  '−y': 'שמאלה ולמעלה ב־150°', '+y': 'ימינה ולמטה במקביל ל־y', '+z': 'אנכית למעלה', '−z': 'אנכית למטה' };

function pointRegistry(topic) {
  const known = [{ name: 'A', p: [0, 0, 0] }, ...Object.entries(topic.POINTS ?? {}).map(([name, p]) => ({ name, p })),
    ...Object.values(topic.isoPoints ?? {}).flat(), ...topic.PROJECTIONS.flatMap(s => s.projection.points)];
  const map = new Map(), named = new Set();
  for (const p of known) if (!map.has(key(p.p)) && !named.has(p.name)) {
    map.set(key(p.p), p); named.add(p.name);
  }
  let index = 0;
  return p => {
    const k = key(p);
    if (!map.has(k)) map.set(k, { name: 'N' + ++index, p });
    return map.get(k);
  };
}

function visibilityQuestion(kind) {
  return { q: 'מה רואים לאורך הקצה במבט הזה?', options: ['רציף', 'מקווקו', 'רציף ומקווקו בחלקים שונים'].map(t =>
    [t, t === kind, t === kind ? 'סגנון הקו תואם את החומר שנמצא לאורך קרני הראייה.' : 'עקוב אחרי הקרן מקצה אל קצה ובדוק אם פאה קודמת לקצה.']) };
}

function buildProjections(topic) {
  if (topic.PROJECTIONS.some(s => s.projection.line)) return topic.PROJECTIONS;
  const { solid } = topic, P = projector(solid), point = pointRegistry(topic);
  const groups = topic.PROJECTIONS.filter(s => s.projection.show.includes('side') && s.id !== 'finish');
  const rank = r => groups.findIndex(s => s.projection.parts.includes(r.part));
  const ordered = solid.edges.toSorted((a, b) => rank(a) - rank(b));
  const edges = new Map(solid.edges.map(e => [e.id, e]));
  const lines = projectionStrokes(solid, 'side', ordered).sort((a, b) => rank(edges.get(a.id)) - rank(edges.get(b.id)));
  const first = topic.PROJECTIONS[0], out = [{ ...first, detail: { chapter: 'ראשית ופריסה' }, law: 'fold',
    what: 'מסמנים את מערכת צירי הפריסה ומעבירים את קו העזר בזווית 45° ממפגש הצירים ימינה ולמטה.',
    why: 'קו העזר מחליף בין עומק אנכי במבט העל לעומק אופקי במבט הצד. נבנה את A₃ בשני צעדים.',
    next: 'מעבירים את עומק A₁ לפני שקוראים את הגובה של A₂.',
    projection: { ...first.projection, points: [] } }], seen = new Map();
  function place(p, group, focus) {
    const station = key(P.side(p));
    if (seen.has(station)) return seen.get(station);
    const end = point(p), label = end.name + '₃';
    seen.set(station, end);
    for (const axis of ['y', 'z']) {
      const height = axis === 'z';
      const id = `side-${out.length + 1}-${axis}`;
      const source = height ? `ב־Π₂ מוצאים את מפלס ${end.name}₂ ומושכים ממנו אופקי לצד.`
        : `ב־Π₁ מוצאים את תחנת ${end.name}₁, הולכים באופקי ימינה עד 45°, ומשם מעלים אנך אל Π₃.`;
      const s = stage(id, `${label} · ${height ? 'קו עזר להעברת גובה' : 'קו עזר להעברת עומק'}`, {
        points: [end], cam: group.cam, ref: height ? SOURCES.views : SOURCES.miter,
        what: source + (height ? ' עוצרים ליד האנך הקיים ומשאירים את האופקי דק.' : 'משאירים את האנך כקו עזר דק.'),
        source: group.source,
        why: height ? 'האופקי שומר גובה והאנך שומר עומק. החיתוך מקיים את שני התנאים באותו זמן.'
          : 'על הקו של 45° שני המרחקים הניצבים מצירי הפריסה שווים. האנך משמר את תחנת העומק בצד.',
        next: height ? 'מסמנים את נקודת החיתוך בפעולה הבאה.' : 'מביאים גובה לאותה נקודה מהחזית.',
        mistake: 'לקחת מידה מנקודה השייכת לפאה אחרת או למדוד לאורך קו 45°.',
        quiz: question(`איזה קו מאתר את ה${height ? 'גובה' : 'עומק'} של ${label}?`,
          height ? 'אופקי מ־Π₂' : 'אופקי מ־Π₁ עד 45° ומשם אנך', 'קו מקביל לקצה הנטוי', 'מדידה לאורך 45°', source),
      });
      out.push({ ...s, parent: group.id, law: height ? 'third' : 'miter', detail: { chapter: group.title,
        start: end, focus: focus ? [focus] : [] }, projection: { ...s.projection, measure: { axis, view: 'side', prior: height, complete: false } } });
    }
    const mark = stage(`side-${out.length + 1}-mark`, `מסמנים את ${label}`, {
      points: [end], cam: group.cam, ref: SOURCES.views,
      what: `מסמנים את ${label} במקום שבו האופקי מ־${end.name}₂ חוצה את אנך העומק שהגיע מ־${end.name}₁.`,
      why: 'זוהי התחנה היחידה במבט הצד שמקיימת את שני התנאים יחד.',
      source: 'שני קווי העזר שכבר שורטטו עבור אותה נקודה בשני המבטים.',
      next: 'מאתרים את הפינה השנייה של הקצה, או מחברים אם כבר סימנו אותה.',
      mistake: 'להמשיך קו גוף מתוך החיתוך בלי לזהות את הפאה או את הקצה.',
      quiz: question(`איפה מסמנים את ${label}?`, 'בדיוק בחיתוך קו הגובה ואנך העומק',
        'בנקודת המפגש עם 45°', 'במקום שבו אנך העומק חוצה את ציר הרוחב', 'בחיתוך נשמרים גם הגובה וגם העומק.'),
    });
    out.push({ ...mark, parent: group.id, law: 'third', detail: { chapter: group.title, start: end },
      projection: { ...mark.projection, mark: true } });
    return end;
  }
  place([0, 0, 0], first, null);
  for (const line of lines) {
    const edge = edges.get(line.id), job = groups[rank(edge)] ?? groups[0];
    const start = place(line.a, job, line.id), target = place(line.b, job, line.id);
    const pair = `${start.name}₃–${target.name}₃`;
    const [a, b] = [P.side(line.a), P.side(line.b)], along = Math.abs(a[0] - b[0]) < 1e-6 ? 'אנך' :
      Math.abs(a[1] - b[1]) < 1e-6 ? 'אופקי' : 'אלכסון בין שתי הנקודות';
    const kind = line.vis ? 'רציף' : 'מקווקו';
    const s = stage(`side-line-${out.length + 1}`, `קו ${pair}`, { points: [start, target], cam: job.cam, ref: SOURCES.visibility,
      what: `מצמידים סרגל ל־${pair} ומשרטטים ${along}. מסמנים ${kind}.`,
      why: `זה היטל של קצה ב${topic.PART_NAMES[edge.part]}. ${line.vis ? 'בניצב ל־Π₃ קרן המבט מגיעה לקצה ללא פאה לפניו.' :
        'במבט משמאל פאה חוסמת את קרן הראייה לפני הקצה.'} ${line.clipped ? 'אזור חופף שכבר מיוצג בקו קיים אינו מוכפל.' : ''}`,
      source: `התחנות שכבר סומנו ב־Π₃. ${job.source}`,
      next: 'מסיימים את הקו הזה ובודקים על הגוף לפני שמסמנים את הקצה הבא.',
      mistake: 'להעתיק סגנון קו ממבט אחר, או להדגיש חיבור בין נקודות שאין ביניהן שפת גוף.',
      quiz: visibilityQuestion(kind),
    });
    out.push({ ...s, parent: job.id, law: line.clipped ? 'overlap' : line.vis ? 'connect' : 'ray',
      detail: { chapter: job.title, start, target, along, kind, focus: [line.id] },
      projection: { ...s.projection, line: { ...line, view: 'side' } } });
  }
  return [...out, topic.PROJECTIONS.at(-1)];
}

function buildIso(topic) {
  if (topic.givenViews?.length === 0) return { steps: topic.STEPS, isoVisibility: topic.isoVisibility };
  const { solid } = topic, P = projector(solid);
  const point = pointRegistry(topic), origin = point([0, 0, 0]);
  const placed = new Map([[key(origin.p), origin]]), done = new Set(), out = [];
  const isoVisibility = { ...topic.isoVisibility };
  const rawHead = new Map(topic.HEAD_ACTIONS?.map(s => [s.id, s]));
  let chapter, parent;
  function transfer(t, title) {
    const [a, b] = t.to, axis = components(a, b)[0], name = axisNames[axis], start = point(a), target = point(b);
    if (axis === undefined) return;
    const direction = signedAxis(solid, 'left', a, b), view = t.view === 'top' ? 'Π₁' : 'Π₂';
    const source = `ב־${view} פותחים מחוגה על קטע המקור הצבוע, במקביל ל־${'xyz'[axis]}. קוראים את הפרש ה${name} בין שתי התחנות.`;
    const d = isoStage(`iso-action-${out.length + 1}`, `${target.name} · ${title}`, { transfers: [t], cam: parent.cam,
      what: `מתחילים ב־${start.name}, מעתיקים את המידה ${guides[direction]} ומסמנים את ${target.name}.`,
      source: source + ' ' + parent.source,
      why: `שינוי לאורך ${'xyz'[axis]} מקבע את ה${name} ושומר את שני הרכיבים האחרים. ${parent.why}`,
      next: 'משאירים את קו ההעברה דק. בשלב הבא מציבים עוד מידה או מחברים רק אם שני קצות הקצה כבר ידועים.',
      mistake: 'למדוד אלכסון או להעתיק זווית במקום למדוד הפרש מקביל לציר.',
    });
    placed.set(key(b), target);
    appendMeasure({ ...d, parent: parent.id, law: 'iso-point', detail: { chapter, start, target, along: direction } });
  }
  function appendMeasure(action) {
    const { detail, transfers, id, parent } = action, { start, target, chapter } = detail;
    const targetName = target.name;
    out.push({ ...action, detail: { ...detail, guideOnly: true },
      what: action.what.replace(/ ומסמנים את .+?\.(?:$| )/, '. '),
      next: `משאירים את קו העזר דק. בפעולה הבאה מסמנים את ${targetName} בקצה ההעברה.` });
    const mark = isoStage(`${id}-mark`, `מסמנים את ${targetName}`, {
      what: `מסמנים רק את ${targetName}, בקצה קו העזר היוצא מ־${start.name}. בודקים את אותה התחנה במבט העל, בחזית ובמודל.`,
      why: 'כיוון הציר משאיר שני רכיבים קבועים. בקצה המידה שהועברה מתקבל גם הערך השלישי, וכך המקום נקבע.',
      source: action.source, next: 'שומרים את הסימון לשימוש במדידה או בחיבור הבא.',
      mistake: 'לחבר מיד את הפינה לפינה אחרת בלי לבדוק שיש ביניהן קצה.',
      quiz: question(`איפה מסמנים את ${targetName}?`, 'בקצה המידה על קו העזר ששרטטנו',
        'בכל מקום על המקביל', 'בחיתוך מקרי עם קצה סמוך', 'גם הכיוון וגם המרחק מנקודת ההתחלה קובעים את הפינה.'),
      cam: action.cam,
    });
    out.push({ ...mark, parent, law: 'iso-point',
      detail: { chapter, start, target, pointOnly: true, leading: [...detail.leading ?? [], ...transfers] } });
  }
  function place(p) {
    if (placed.has(key(p))) return;
    let start = [...placed.values()].sort((a, b) => components(a.p, p).length - components(b.p, p).length || dist(a.p, p) - dist(b.p, p))[0].p;
    for (const axis of components(start, p)) {
      const next = start.map((v, i) => i === axis ? p[i] : v);
      transfer(T(axis === 2 ? 'front' : 'top', start, next, start, next, axisNames[axis]), `הפרש ${axisNames[axis]}`);
      start = next;
    }
  }
  const edges = new Map(solid.edges.map(e => [e.id, e]));
  function connect(id) {
    if (done.has(id)) return;
    const e = edges.get(id);
    place(e.a); place(e.b); done.add(id);
    const start = point(e.a), target = point(e.b), label = `${start.name}–${target.name}`;
    const direction = signedAxis(solid, 'left', e.a, e.b);
    const mask = edgeRuns(solid, e, P.iso('left'), kEye('left'));
    isoVisibility[id] = mask;
    const visible = mask.some(r => r.vis), hidden = mask.some(r => !r.vis);
    const kind = visible && hidden ? 'רציף ומקווקו בחלקים שונים' : visible ? 'רציף' : 'מקווקו';
    const state = visible && hidden ? 'מסמנים את מקום המפגש עם היטל גבול הפאה המסתירה. בשרטוט הסופי מדגישים רק את החלק הנראה.'
      : visible ? 'בכיוון K הקרניים מגיעות לשפה, ולכן מדגישים אותה.' : 'פאה פוגשת את קו הראייה לפני הקצה. משאירים את ההסתרה כשכבת בדיקה.';
    const d = isoStage(`iso-edge-${id}`, `קצה ${label}`, { edges: [id], cam: parent.cam,
      what: `מחברים את ${label}${direction ? ` במקביל לכיוון ${direction}` : ' בסרגל דרך שתי הפינות'}. ${state}`,
      source: `שני קצות הקצה שסימנו. ${parent.source}`,
      why: `זהו קצה של ${topic.PART_NAMES[e.part]}. ${direction ? 'רק רכיב אחד משתנה בין הפינות.' : 'יותר מרכיב אחד משתנה, ולכן השיפוע נוצר מהחיבור.'} ${parent.why}`,
      next: 'בודקים את הקו הזה משני כיוונים במודל לפני שעוברים לקו הבא.',
      mistake: 'להדגיש קו עזר או למדוד זווית של קצה שהשתנה בהטלה.',
      quiz: visibilityQuestion(kind),
    });
    out.push({ ...d, parent: parent.id, law: hidden ? visible ? 'partial' : 'ray' : direction ? 'connect' : 'iso-slope',
      detail: { chapter, start, target, edge: id, along: direction || 'דרך שתי הפינות', kind, breaks: mask.slice(1).map(r => r.a) } });
  }
  for (const s of topic.STEPS) {
    parent = s; chapter = s.title;
    const head = rawHead.size && HEAD_GROUPS.find(g => g.id === s.id);
    if (head) {
      for (const id of head.members) {
        const action = rawHead.get(id);
        for (const e of action.edges) done.add(e);
        const item = { ...action, parent: s.id };
        if (item.transfers.length) appendMeasure(item);
        else out.push(item);
      }
    } else if (!s.transfers.length && !s.edges.length) out.push(s);
    else {
      for (const t of s.transfers) { place(t.to[0]); transfer(t, t.label); }
      for (const id of s.edges) connect(id);
    }
  }
  return { steps: out, isoVisibility };
}

export function actionPlan(topic, projections) {
  return projections ? { steps: buildProjections(topic), isoVisibility: topic.isoVisibility } : buildIso(topic);
}

export function lawForStep(s, projections, solid) {
  if (s.law) return LAWS[s.law];
  if (['k1', 'k2', 'system', 'given'].includes(s.id)) return LAWS.k;
  if (s.id === 'axes') return LAWS['iso-axes'];
  if (s.id === 'datum') return LAWS.fold;
  if (s.id === 'head-open-contact' || s.id === 'cap') return LAWS.intersection;
  if (s.id === 'head-visibility-break' || s.detail?.breaks?.length || s.detail?.kind === 'גלוי בחלקו') return LAWS.partial;
  if (['finish', 'check'].includes(s.id) || ['מקווקו', 'נסתר כולו'].includes(s.detail?.kind)) return LAWS.ray;
  if (s.projection?.measure?.axis === 'y') return LAWS.miter;
  if (s.projection?.measure) return LAWS.third;
  if (s.projection?.line) return LAWS.connect;
  const e = s.detail?.edge && solid.edges.find(e => e.id === s.detail.edge);
  if (e) return LAWS[components(e.a, e.b).length > 1 ? 'iso-slope' : 'connect'];
  if (s.transfers.length) return LAWS['iso-point'];
  return LAWS[projections ? 'third' : 'iso-slope'];
}
