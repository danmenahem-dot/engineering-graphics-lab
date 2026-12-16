import { dist, dot, isHidden, kEye, lerp, projector, signedAxis, sub, VIEW_EYE } from '../../core/geometry.mjs?v=0cfa527637';
import { axesStep, cleanIso, ISO_CAM, isoStage, question, SOURCES, stage, T, VIEW_CAM } from '../lesson-data.mjs?v=0cfa527637';

const EPS = 1e-6;
const key = p => p.map(x => Math.round(x / EPS)).join(',');
const changes = (a, b) => [0, 1, 2].filter(i => Math.abs(b[i] - a[i]) > EPS);
const partName = { base: 'הבסיס', wall: 'הדופן', rib: 'צלע החיזוק' };
const viewName = { side: 'Π₃', front: 'Π₂', top: 'Π₁' };
const subscript = { side: '₃', front: '₂', top: '₁' };
const dirs = { '−x': 'ימינה ולמעלה ב־30°', '+x': 'שמאלה ולמטה לאורך x',
  '−y': 'שמאלה ולמעלה ב־150°', '+y': 'ימינה ולמטה לאורך y', '+z': 'אנכית למעלה', '−z': 'אנכית למטה' };
const pair = (a, b) => `⁦${a}–${b}⁩`;
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];

function lineReason(solid, edge) {
  const isOn = (p, a, b) => Math.abs(dist(a, p) + dist(p, b) - dist(a, b)) < EPS;
  const faces = solid.faces.filter(f => f.v.some((a, i) => {
    const b = f.v[(i + 1) % f.v.length];
    return isOn(edge.a, a, b) && isOn(edge.b, a, b);
  }));
  const flatten = f => {
    const [x, y, z] = f.n.map(Math.abs);
    if (z > 1 - EPS) {
      if (f.v[0][2] < EPS) return 'התחתית';
      return f.part === 'wall' ? 'משטח הדופן האופקי' : 'המשטח העליון של הבסיס';
    }
    if (z > EPS) return 'הפאה המשופעת של החיזוק';
    if (x > EPS && y > EPS) return 'הפאה הקטומה';
    if (f.part === 'rib') return 'הדופן הצדית של החיזוק';
    return y > 1 - EPS ? 'פאה קדמית או אחורית' : 'פאה צדית';
  };
  const names = [...new Set(faces.map(flatten))];
  return names.length > 1 ? `כאן נמצא המפגש בין ${names[0]} לבין ${names[1]}.` : `כאן עובר קצה ממשי של ${partName[edge.part]} בגוף.`;
}

function visibilityQuiz(label, kind, explanation) {
  return { q: `מה סוג הקו של ${label} במבט הזה?`,
    options: ['רציף', 'מקווקו', 'רציף ומקווקו בחלקים שונים'].map(value => [
      value, value === kind, value === kind ? explanation : 'בדוק אם פאה נמצאת בין הצופה לבין הקצה.',
    ]) };
}

// Physical edges can coincide on paper. Keep coverage once, with continuous lines taking precedence.
export function projectionStrokes(solid, view, edgeOrder) {
  const project = projector(solid)[view];
  const candidates = edgeOrder.flatMap(e => edgeRuns(solid, e, project, VIEW_EYE[view]));
  candidates.sort((a, b) => Number(b.vis) - Number(a.vis));
  const accepted = [];
  for (const r of candidates) {
    const a = project(r.a), b = project(r.b), d = sub2(b, a), squared = d[0] ** 2 + d[1] ** 2;
    if (squared < EPS) continue;
    let open = [[0, 1]];
    for (const prior of accepted) {
      const u = sub2(project(prior.a), a), v = sub2(project(prior.b), a);
      if (Math.abs(cross(d, u)) > EPS || Math.abs(cross(d, v)) > EPS) continue;
      const stations = [u, v].map(p => (d[0] * p[0] + d[1] * p[1]) / squared).sort((x, y) => x - y);
      open = open.flatMap(([start, end]) => stations[1] <= start + EPS || stations[0] >= end - EPS ? [[start, end]] :
        [[start, Math.min(end, stations[0])], [Math.max(start, stations[1]), end]].filter(([x, y]) => y - x > EPS));
    }
    for (const [start, end] of open) {
      accepted.push({ id: r.id, a: lerp(r.a, r.b, start), b: lerp(r.a, r.b, end), vis: r.vis,
        clipped: start > EPS || end < 1 - EPS });
    }
  }
  return accepted;
}
const sub2 = (a, b) => [a[0] - b[0], a[1] - b[1]];

// The boundary of an occluding face determines the precise station where a line changes style.
export function edgeRuns(solid, e, project, eye) {
  const a = project(e.a), d = sub2(project(e.b), a), d2 = d[0] ** 2 + d[1] ** 2;
  if (d2 < EPS) return [];
  const cuts = [0, 1];
  const cut = t => { if (t > EPS && t < 1 - EPS) cuts.push(t); };
  for (const face of solid.faces) {
    if (Math.abs(dot(face.n, eye)) < EPS) continue;
    const slope = dot(face.n, sub(e.b, e.a));
    if (Math.abs(slope) > EPS) cut(dot(face.n, sub(face.v[0], e.a)) / slope);
    const polygon = face.v.map(project);
    for (const [i, p] of polygon.entries()) {
      const v = sub2(polygon[(i + 1) % polygon.length], p), u = sub2(p, a), den = cross(d, v);
      if (Math.abs(den) > EPS) {
        const at = cross(u, d) / den;
        if (at >= -EPS && at <= 1 + EPS) cut(cross(u, v) / den);
      } else if (Math.abs(cross(u, d)) < EPS) {
        for (const p of [u, [u[0] + v[0], u[1] + v[1]]]) cut((p[0] * d[0] + p[1] * d[1]) / d2);
      }
    }
  }
  cuts.sort((a, b) => a - b);
  const parts = [];
  for (let i = 1; i < cuts.length; i++) {
    const from = cuts[i - 1], to = cuts[i];
    if (to - from < EPS) continue;
    const vis = !isHidden(solid, lerp(e.a, e.b, (from + to) / 2), eye);
    if (parts.at(-1)?.vis === vis) parts.at(-1).to = to;
    else parts.push({ from, to, vis });
  }
  return parts.map(({ from, to, vis }) => ({ id: e.id, a: lerp(e.a, e.b, from), b: lerp(e.a, e.b, to), vis }));
}

export function bracketWalkthrough(solid, named, thickness) {
  const [A, B, C, P, Q, U] = named;
  const names = new Map(named.map(q => [key(q.p), q]));
  const alphabet = 'DEFGHIJKLMNORSTVWXYZ';
  let n = 0, helper = 0;
  const node = p => {
    const id = key(p);
    if (!names.has(id)) {
      const i = n++;
      names.set(id, { name: alphabet[i % alphabet.length] + (i >= alphabet.length ? '′' : ''), p });
    }
    return names.get(id);
  };
  const physical = new Set(solid.edges.flatMap(e => [key(e.a), key(e.b)]));
  for (const e of solid.edges) { node(e.a); node(e.b); }
  const point = p => names.get(key(p)) ?? { name: `a${++helper}`, p };
  const reason = new Map(solid.edges.map(e => [e.id, lineReason(solid, e)]));
  const pq = solid.edges.find(e => [e.a, e.b].some(v => key(v) === key(P.p)) && [e.a, e.b].some(v => key(v) === key(Q.p)));
  const outline = solid.edges.toSorted((a, b) => Number(b.id === pq.id) - Number(a.id === pq.id));
  const figure = [];
  const isoVisibility = {};
  const isoProject = projector(solid).iso('left');
  const placed = new Map([[key(A.p), A]]);
  const phases = [
    'תחתית הבסיס · היקף וקטימות', 'עובי הבסיס · פאות ושפות עליונות', 'הדופן האחורית והמדרגות', 'צלע החיזוק',
  ];
  const phase = e => {
    if (e.part === 'rib') return 3;
    const h = Math.max(e.a[2], e.b[2]);
    return h < EPS ? 0 : h <= thickness + EPS ? 1 : 2;
  };

  for (const e of solid.edges.toSorted((a, b) => phase(a) - phase(b))) {
    const chapter = phases[phase(e)];
    let [start, target] = [node(e.a), node(e.b)];
    if (!placed.has(key(start.p)) && placed.has(key(target.p)) ||
        e.id === pq.id && start.name === Q.name) [start, target] = [target, start];
    for (const end of [start, target]) {
      if (placed.has(key(end.p))) continue;
      let from = [...placed.values()].sort((a, b) => changes(a.p, end.p).length - changes(b.p, end.p).length ||
        dist(a.p, end.p) - dist(b.p, end.p))[0];
      const leading = [];
      const axes = changes(from.p, end.p);
      for (const [i, axis] of axes.entries()) {
        const last = i === axes.length - 1;
        const next = last ? end : point(from.p.map((x, j) => j === axis ? end.p[j] : x));
        const view = axis === 2 ? 'front' : 'top', concept = ['רוחב', 'עומק', 'גובה'][axis];
        const sign = signedAxis(solid, 'left', from.p, next.p);
        const transfer = T(view, from.p, next.p, from.p, next.p, `${concept} עד ${end.name}`);
        const source = axis === 2
          ? `ב־Π₂ מסמנים את מפלס הגובה של ${from.name} ואת המפלס של ${end.name}. מודדים ביניהם באנך.`
          : `ב־Π₁ מודדים ${concept} בין שתי תחנות ${'xy'[axis]} של ${from.name} ושל ${end.name}, במקביל לציר ${'xy'[axis]}.`;
        figure.push({
          ...isoStage(`bracket-place-${figure.length + 1}`, `${end.name} · מעבירים ${concept}`, {
            transfers: [transfer], cam: ISO_CAM,
            what: `פותחים מחוגה על הקטע הצבוע ב־${viewName[view]}. מהנקודה ${from.name} מעתיקים ${dirs[sign]} ומסמנים את ${next.name}.`,
            source, why: `העברה במקביל ל־${'xyz'[axis]} משנה רק את ה${concept}. ${last ? 'כך נקבעת נקודת הקצה של הקו הבא.' : 'זהו סימון ביניים עד להעברת המידה הבאה.'}`,
            next: last ? 'מסמנים גם את הקצה השני לפני שמחברים.' : 'משאירים את קו העזר הדק ומתקדמים למידה הבאה.',
            mistake: 'למדוד את אורך האלכסון במבט המקור במקום את ההפרש המקביל לציר.',
          }),
          detail: { chapter, start: from, target: next, along: `${sign} · ${dirs[sign]}`, leading: [...leading] },
        });
        leading.push(transfer);
        from = next;
        placed.set(key(next.p), next);
      }
    }
    const label = pair(start.name, target.name);
    const sign = signedAxis(solid, 'left', start.p, target.p);
    const mask = edgeRuns(solid, e, isoProject, kEye('left'));
    isoVisibility[e.id] = mask;
    const kind = mask.every(r => r.vis) ? 'רציף' : mask.every(r => !r.vis) ? 'מקווקו' : 'רציף ומקווקו בחלקים שונים';
    const occlusion = kind === 'רציף' ? 'מכיוון המבט שנבחר כל הקצה גלוי.' :
      kind === 'מקווקו' ? 'פאה קדמית מסתירה את הקצה בכיוון המבט. אפשר לבדוק בסיבוב המודל.' :
        'מסמנים את המפגש עם היטל השפה של הפאה החוסמת. שם מחליפים בין קו רציף למקווקו.';
    figure.push({
      ...isoStage(e.id === pq.id ? 'rib' : `bracket-edge-${e.id}`, `קצה ${label}`, {
        edges: [e.id], cam: ISO_CAM,
        what: `מצמידים סרגל לשתי הנקודות שכבר סומנו ומחברים ${label}. ${occlusion}`,
        why: reason.get(e.id), source: 'הרוחב והעומק מגיעים מ־Π₁ והגובה מ־Π₂. משווים את שני קצות החיבור לפאות במודל.',
        next: 'מסיימים את הקצה הזה במחברת לפני שעוברים לקצה הבא.',
        mistake: 'לחבר נקודות לפי הקִרבה על הדף או להעתיק את זווית הקו מההיטל.',
        quiz: visibilityQuiz(label, kind, occlusion),
      }),
      detail: { chapter, start, target, edge: e.id, kind, breaks: mask.slice(1).map(r => r.a),
        along: sign ? `${sign} · ${dirs[sign]}` : 'דרך שתי נקודות הקצה' },
    });
  }

  const projections = [];
  for (const [view, name] of [['side', 'צד שמאל'], ['front', 'חזית'], ['top', 'על']]) {
    const chapter = `Π${subscript[view]} · ${name}`;
    const project = projector(solid)[view];
    const seen = new Map();
    const path = view === 'side' ? 'view' : view;
    const sourceInfo = view === 'side' ? [
      ['y', 'עומק', 'קוראים את העומק במקביל לציר העומק באיזומטריה. ב־Π₃ מודדים ממיקום A₃ שבשפה הקדמית לצד שמאל, ומעלים אנך בתחנה שקיבלנו.'],
      ['z', 'גובה', 'קוראים את הגובה לאורך z באיזומטריה. ב־Π₃ מושכים אופקי עד לאנך של תחנת העומק.'],
    ] : view === 'front' ? [
      ['z', 'גובה', 'מ־Π₃ מעבירים את הגובה באופקי שמאלה, אל אזור החזית.'],
      ['x', 'רוחב', 'קוראים את תחנת הרוחב לאורך x באיזומטריה. מורידים אנך בחזית עד קו הגובה שהועבר מהצד.'],
    ] : [
      ['y', 'עומק', 'מ־Π₃ יורדים באנך עד קו 45° ופונים שמאלה על אופקי אל אזור מבט העל.'],
      ['x', 'רוחב', 'מורידים אנך מנקודת הרוחב התואמת ב־Π₂ עד לקו העומק שהועבר דרך 45°.'],
    ];
    for (const [lineIndex, segment] of projectionStrokes(solid, view, outline).entries()) {
      const ends = [segment.a, segment.b].map(p => {
        const station = key(project(p));
        if (!seen.has(station)) {
          const end = physical.has(key(p)) ? node(p) : point(p);
          seen.set(station, end);
          const name = end.name + subscript[view];
          for (const [i, [axis, concept, instruction]] of sourceInfo.entries()) {
            const id = view === 'side' && end.name === Q.name && i === 1 ? 'profile' : `bracket-${view}-point-${projections.length + 1}`;
            const record = stage(id, `${name} · ${concept}`, {
              points: [end], path, cam: VIEW_CAM[view], ref: view === 'top' ? SOURCES.miter : SOURCES.views,
              what: `${instruction} ${i ? `מסמנים ${name} בחיתוך.` : 'משאירים קו עזר דק למידה הבאה.'}`,
              source: view === 'top' ? (i ? 'תחנת רוחב ב־Π₂.' : 'תחנת העומק ב־Π₃ והפנייה ב־45°.') :
                view === 'front' && !i ? 'גובה נקודת המקור ב־Π₃.' : `רכיב ה${concept} של ${end.name} בגוף האיזומטרי הנתון.`,
              why: i ? `ל־${name} דרושים שני רכיבים. חיתוך קווי העזר מקבע את שניהם באותה נקודה.` :
                `קו העזר שומר את רכיב ה${concept} של נקודת המקור.`,
              next: i ? 'מקבעים את נקודת הקצה השנייה או מחברים כשהיא כבר נמצאת על הדף.' : 'משלימים את המידה השנייה של אותה נקודה.',
              mistake: 'להעתיק את אורך האלכסון או את השיפוע שלו במקום לקרוא רכיב יחיד לפי הציר.',
              quiz: question(`איזה קו עזר מעביר את ה${concept} ל־${name}?`,
                axis === 'y' && view === 'top' ? 'אנך עד 45° ומשם אופקי שמאלה' :
                  axis === 'z' ? 'אופקי ממפלס הגובה' : axis === 'y' ? 'אנך מתחנת העומק' : 'אנך מתחנת הרוחב',
                'אלכסון מקביל לצלע החיזוק', 'קו לפי האורך הכולל של הקצה', instruction),
            });
            projections.push({ ...record, detail: { chapter, focus: [segment.id] },
              projection: { ...record.projection, measure: { axis, view, complete: i === 1 } } });
          }
        }
        return seen.get(station);
      });
      const label = pair(...ends.map(p => p.name + subscript[view]));
      const d = sub2(project(segment.b), project(segment.a));
      const direction = Math.abs(d[0]) < EPS ? 'אנכי' : Math.abs(d[1]) < EPS ? 'אופקי' : 'אלכסוני דרך שתי הנקודות';
      const why = Math.abs(d[0]) < EPS ? 'שתי הנקודות נמצאות באותה תחנה אופקית של המבט.' :
        Math.abs(d[1]) < EPS ? 'שתי הנקודות נמצאות על אותו אופקי של המבט.' : 'שני הרכיבים המוצגים במבט משתנים בין הקצוות.';
      const occlusion = segment.vis ? 'הקצה פונה אל הצופה במבט הזה ולכן מסמנים רציף.' : 'פאה קרובה חוסמת את הקצה במבט הזה ולכן מסמנים מקווקו.';
      const checkVisibility = view === 'side' ? 'עוקבים אחרי קו הראייה משמאל. ב־Π₁ בודקים אם יש לפני הקצה חומר באותו עומק.'
        : view === 'front' ? 'עוקבים אחרי קו הראייה מהשפה הקדמית. ב־Π₃ רואים מה נמצא לפני הקצה באותו גובה.'
          : 'עוקבים אחרי קו הראייה מלמעלה. ב־Π₂ או ב־Π₃ בודקים אם פאה גבוהה יותר מכסה את תחנת הקצה.';
      const record = stage(`bracket-${view}-line-${lineIndex + 1}`, `קו ${label}`, {
        points: ends, path, cam: VIEW_CAM[view], ref: SOURCES.visibility,
        what: `מחברים ${label} בקו ${direction}. ${occlusion}`,
        why: `${why} ${reason.get(segment.id)} ${checkVisibility}`,
        source: `שתי נקודות הקצה שסומנו ב־${viewName[view]}. ${segment.clipped ? 'הקטע מתחיל או נגמר בגבול החפיפה עם קו שכבר קיים במבט.' : 'בודקים את החיבור מול הקצה הצבוע בגוף הנתון.'}`,
        next: 'מסיימים את סימון הקו לפני שמתחילים את הקו הבא.',
        mistake: 'לחבר נקודות שלא שייכות לאותו קצה או להעתיק את סגנון הקו ממבט אחר.',
        quiz: visibilityQuiz(label, segment.vis ? 'רציף' : 'מקווקו', occlusion),
      });
      projections.push({ ...record, detail: { chapter, start: ends[0], target: ends[1], along: direction,
        kind: segment.vis ? 'רציף' : 'מקווקו', focus: [segment.id] },
      projection: { ...record.projection, line: { ...segment, view } } });
    }
  }
  return {
    projections, isoVisibility,
    iso: [
      axesStep('בתמונה אין חץ K. משתמשים בכיוון ההסתכלות של האיזומטריה הנתונה. A היא ראשית עזר בפינת המלבן המקיף את הרצפה.'),
      ...figure, { ...cleanIso(), source: 'משווים למודל במבט שנבחר ולשלושת ההיטלים.',
        quiz: visibilityQuiz('קצה שנראה לכל אורכו', 'רציף', 'אפשר לעקוב אחר הקצה בלי שפאה תסתיר אותו.') },
    ],
  };
}
