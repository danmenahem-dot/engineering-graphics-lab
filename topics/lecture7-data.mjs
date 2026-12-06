import { dist, isHidden, kEye, lerp, projector, runs, signedAxis, VIEW_EYE } from '../core/geometry.mjs';
import { plateSteps } from '../core/plate-figure.mjs';
import { edgeRuns, projectionStrokes } from './isometry-k/bracket-walkthrough.mjs';
import { BLOCKS, blockSolid, candidatesFor, dataLines, ON_PAGE, SCALE } from './lecture7-blocks.mjs';
import { pyramid, sectionExample, sectionRings, signed, toTrueSize } from './lecture7-sections.mjs';

export const NAMES = { front: 'Π₂', top: 'Π₁', side: 'Π₃' };
export const SUB = { front: '₂', top: '₁', side: '₃' };
const LABELS = { front: 'חזית', top: 'על', side: 'צד שמאל' };
const axisNames = ['רוחב x', 'עומק y', 'גובה z'];
const key = p => p.map(x => Math.round(x * 100000)).join(',');
const near = 1e-6;
const norm2 = p => p.map(v => v / SCALE);
const pair = (a, b) => `${a.name}–${b.name}`;
const change = (a, b) => [0, 1, 2].filter(i => Math.abs(a[i] - b[i]) > near);
const realEdge = (a, b, edge) => dist(edge.a, a) + dist(a, edge.b) <= dist(edge.a, edge.b) + near &&
  dist(edge.a, b) + dist(b, edge.b) <= dist(edge.a, edge.b) + near;
const VIEWS = Object.keys(NAMES);

function action(chapter, title, what, why, law, q, correct, wrong, moreWrong, frame = {}) {
  return { chapter, title, what, why, law, q, options: [correct, wrong, moreWrong], ...frame };
}

const FIGURES = [
  { id: 'fig-1', title: 'Fig. 1 · גוף צינורי ואוגנים', slide: 11, kind: 'example',
    given: 'מבט אורך ושתי תוצאות חתך לידו. בפיגורה מופיעים A–A ו־B–B בכיוונים מסומנים.',
    clue: 'עתה התבונן באזור המפוספס. הטבעת היא הדופן שחוצים. האזור הפנימי מייצג מעבר פתוח.',
    infer: 'בגוף עם מעבר גלילי חיתוך ניצב לציר מראה את גבול החלל ואת עובי הדופן. מבט אורך מציג גם פרטים מעבר למישור, לפי הסימון והכיוון.',
    note: 'דגם סכמטי של השרוול והאוגנים. פרטי החיבור הקטנים מופיעים בשרטוט המקורי.' },
  { id: 'fig-2', title: 'Fig. 2 · צינור עם הסתעפות', slide: 11, kind: 'example',
    given: 'מבט על וחתך אורך של הסתעפות, לצד המחשה של הגוף ומישור החיתוך.',
    clue: 'בשרטוט העליון המעגלים מתארים את ההסתעפות. בחתך האורך עוקבים אחרי מעבר החלל מהצינור הראשי אל ההסתעפות.',
    infer: 'מישור שעובר לאורך צירי המעברים חושף את שני החללים במקום שבו הם מתחברים. חומר בלבד מקווקו בהצלבה.',
    note: 'דגם סכמטי פוליגונלי של שני מעברים גליליים מחוברים.' },
  { id: 'fig-3', title: 'Fig. 3 · מזלג עם קדח', slide: 11, kind: 'example',
    given: 'הגוף, מישור סימטריה לאורך הגוף, הפרדה מרחבית של החצאים ומבט עם חתך מסומן.',
    clue: 'עקוב בנפרד אחר הקדח העובר בראש העגול ואחר הרווח בין השיניים. הרווח והקדח הם חללים נפרדים.',
    infer: 'כשמישור החיתוך עובר גם לאורך השיניים וגם בציר הקדח, הוא חושף שניהם. הפסים מסמנים רק שטח שבו המישור פגש חומר.',
    note: 'דגם סכמטי של מזלג, קדח עובר וחריץ בין השיניים.' },
  { id: 'fig-4', title: 'Fig. 4 · ברך צינור ושני מבטים', slide: 11, kind: 'example',
    given: 'מבט גוף צינורי מכופף. A–A ליד קצה משופע, וחץ B מגדיר מבט של הקצה השני.',
    clue: 'השווה בין A–A למבט B: חצי A מציינים מישור חתך, וחץ B מציין כיוון מבט.',
    infer: 'באזור עקום בוחרים מישור לפי ציר הקצה המקומי. בדוגמה של B תוצאת המרצה היא מבט בכיוון החץ, בלי להניח שבוצע חתך חדש.',
    note: 'דגם סכמטי של הברך והקדח. הכפתור B מסובב אל הקצה השני. פרטי האוגן המקורי נמצאים בתמונה.' },
];

export const ITEMS = [...BLOCKS.map(item => ({ ...item, kind: 'block', slide: 10,
  given: 'נתונים שלושה היטלים פרוסים על רשת. בכל היטל משתמשים קודם בקווים המודפסים, ואז בודקים איפה חסר קפל או קצה.',
  note: 'המבנה בנוי לפי תחנות הרשת, ללא מידות רשמיות. הפתרון מניח פאות מקבילות ללוחות.' })),
  ...FIGURES,
  { id: 'cut-12', title: 'שקופית 12 · פירמידה וחתך A–A', slide: 12, kind: 'cut',
    given: 'Π₂ ו־Π₃ הם משולשים. Π₁ הוא ריבוע מסובב עם אלכסונים. בחזית נתונה עקבת מישור A–A וחצי מבט.',
    clue: 'בחזית A–A חוצה את קווי המתאר ואת הקו האמצעי. העל מראה שלקו האמצעי מתאימות שתי צלעות בשני עומקים.',
    infer: 'מישור A–A נראה כשפה ב־Π₂. כל מפגש בחזית קובע את x,z. רק במבט העל אפשר להבחין בשני העומקים שנראים באותה תחנה בחזית.',
    note: 'הפרופורציות נקראו מהשקופית. בניית גודל אמיתי משתמשת בלוח עזר המקביל ל־A–A.' },
  { id: 'cut-13', title: 'שקופית 13 · חתך דרך פירמידה וחלל', slide: 13, kind: 'cut',
    given: 'Π₂ ו־Π₁ נתונים, ללא מבט צד. המקווקווים מסמנים חלל פנימי מרובע. בחזית נתונה עקבת A–A עולה ימינה.',
    clue: 'עקוב אחרי A–A גם במעטפת וגם במקווקווים. משווים את גובה החיתוך עם תקרת החלל לפני שקובעים אם צריך גבול פנימי.',
    infer: 'השחזור מפרש את המקווקווים ככיס מרובע הפתוח בתחתית. החתך חוצה את הכיס לפני תקרתו ולכן מתקבל תחום חומר עם חור.',
    note: 'גובה הכיס וקווי החיתוך נקראו מהשרטוט. הפתח כלפי התחתית הוא הפרשנות התואמת את קווי המקור. לא נתונו מידות או סימון מפורש של פנים החלל.' },
];

export const METHOD_CUT = [
  ['מזהים את סוג המישור', 'העקבה A–A מצוירת בחזית כקו, ולכן המישור ניצב ל־Π₂. כל נקודות החתך נמצאות בחזית על הקו הזה.'],
  ['סופרים מפגשים, צלע אחר צלע', 'עוברים על כל צלע ושפה של הגוף, כולל המקווקוות של החלל, ושואלים אם העקבה פוגשת אותה. ממספרים כל מפגש. כששתי צלעות מתלכדות בחזית, רושמים שני מספרים.'],
  ['מעבירים כל נקודה למבט העל', 'מורידים קו צמד מהמפגש אל ההיטל של אותה צלע ב־Π₁. צלע אנכית נראית בעל כנקודה, ושם נמצאת גם נקודת החיתוך שלה.'],
  ['מחברים לפי פאות', 'מחברים רק שתי נקודות שנמצאות על אותה פאה. המעטפת נותנת מצולע חיצוני, וחלל נותן מצולע פנימי נפרד.'],
  ['בודקים נראות', 'לכל קטע בודקים אם חומר מכסה אותו מכיוון המבט. קטע מכוסה מסומן במקווקו.'],
  ['משרטטים ציר עזר', 'מעבירים ציר מקביל לעקבה, במקום פנוי בדף. מכל נקודה שעל העקבה מוציאים ניצב אל הציר.'],
  ['מעתיקים עומקים', 'על כל ניצב מסמנים את העומק y של הנקודה, כפי שנמדד ב־Π₁ מקו ייחוס אחד. שומרים על אותו קו ייחוס ועל אותו צד לכל הנקודות.'],
  ['מחברים ומקווקווים', 'מחברים באותו סדר שבו חוברו הנקודות בעל. מקווקווים רק את השטח שעובר בחומר, והחלל נשאר ריק.'],
  ['בודקים לפני הגשה', 'מספר הנקודות זהה בכל המבטים. אורך החתך לאורך הציר שווה לקטע שעל העקבה בחזית. כל עומק שווה לעומק שנמדד בעל.'],
];
export const METHOD = [
  ['מזהים את המבטים', 'מסמנים Π₂, Π₁, Π₃ ואת כיוון העומק בזווית הראשונה כדי להעביר כל תחנה לצד הנכון.'],
  ['רושמים מה כל היטל שומר', 'חזית שומרת x,z, על שומר x,y וצד שומר y,z. כל נקודה צריכה שני רכיבים במבט המטרה.'],
  ['מזהים נקודות תואמות', 'בוחרים קודקוד שניתן לעקוב אחריו במודל. תחנה משותפת מחזקת התאמה רק כשיש קשר לקצה או לפאה.'],
  ['מזהים פאות וקצוות', 'מבדילים בין גבול פאה, קפל, קו מתאר וקו עזר. אותו ציור עלול לייצג יותר מקצה אחד.'],
  ['בודקים את ההתאמה', 'אותו x בחזית ובעל, אותו עומק בעל ובצד, ואותו גובה בחזית ובצד. תחנה חסרה שולחת למבט המקור.'],
  ['מנסחים מה חסר', 'לפני הסרגל אומרים איזו פאה או שפה בגוף עדיין לא מיוצגת במבט המטרה.'],
  ['בוחרים חוק', 'מקבילות, הטלה לנקודה, קו צמד, קפל או נראות. בדוק את התנאי לפני שאתה משתמש בחוק.'],
  ['מעבירים קווי עזר', 'מושכים קו דק ששומר רכיב אחד. העברת עומק מחליפה כיוון בפריסה באמצעות 45°.'],
  ['מסמנים את החיתוך', 'שני קווי העזר מיישמים שני תנאים. נקודת החיתוך מקיימת את שניהם.'],
  ['מחברים קצוות אמיתיים', 'הסרגל עובר רק בין נקודות שיש ביניהן קצה או קו מתאר. בהיטל קצה יכול גם להצטמצם לנקודה.'],
  ['בודקים נראות', 'בודקים מה פוגשת קרן ניצבת בדרך לקצה. קו רציף קודם לנסתר על חלק חופף.'],
  ['משווים למקור', 'בודקים רכיבים משותפים, תחנות ועצירות של קווים. כשיש שתי השלמות, מפרידים בין הנחה לבין מסקנה.'],
  ['בונים איזומטריה', 'בוחרים מבט וצירים, מעתיקים Δx, Δy, Δz בקנה מידה אחיד ואז מחברים. אורך אלכסוני מועתק ישירות רק כשהמבט שומר אותו.'],
];

function getViews(solid) {
  return Object.fromEntries(VIEWS.map(view => [view, projectionStrokes(solid, view, solid.edges)]));
}

function projectedSubtraction(r, view, known) {
  const project = ON_PAGE[view], a = norm2(project(r.a)), b = norm2(project(r.b));
  const dir = b.map((x, i) => x - a[i]), length = dir[0] ** 2 + dir[1] ** 2;
  if (length < near) return [];
  let portions = [[0, 1]];
  for (const [c, d] of known) {
    const delta = [c, d].map(p => p.map((x, i) => x - a[i]));
    if (delta.some(([x, y]) => Math.abs(dir[0] * y - dir[1] * x) > near)) continue;
    const [from, to] = delta.map(([x, y]) => (dir[0] * x + dir[1] * y) / length).sort((x, y) => x - y);
    portions = portions.flatMap(([u, v]) => from >= v - near || to <= u + near ? [[u, v]] :
      [[u, Math.min(v, from)], [Math.max(u, to), v]].filter(([p, q]) => q - p > near));
  }
  return portions.map(([u, v]) => ({ ...r, a: lerp(r.a, r.b, u), b: lerp(r.a, r.b, v), view }));
}

function knownStation(item, p, target) {
  return VIEWS.filter(view=>view!==target).reduce((score,view)=>{
    const pos=norm2(ON_PAGE[view](p));
    return score+dataLines(item.views[view]).reduce((best,[a,b])=>{
      const along=dist(a,pos)+dist(pos,b)-dist(a,b);
      return Math.max(best, dist(a,pos)<near||dist(b,pos)<near ? 2 : along<near ? 1 : 0);
    },0);
  },0);
}

function blockProjectionPlan(item, viewLines, registry) {
  const steps = [action('קריאת הנתון', 'מה חֲסֵר בשרטוט?', item.clue, item.infer, 'coordinates',
    'לפני השלמה, מה תבדוק?', 'אילו פינות ופאות חוזרות באותן תחנות במבטים הנתונים', 'איזה קו אפשר להאריך לפי העין', 'רק את מבט החזית')];
  const projectAxes = { front: [[0, 'top'], [2, 'side']], top: [[0, 'front'], [1, 'side']], side: [[1, 'top'], [2, 'front']] };
  for (const view of ['top', 'front', 'side']) {
    const chapter = `השלמת ${NAMES[view]} · ${LABELS[view]}`, placed = new Set();
    const extra = viewLines[view].flatMap(r => projectedSubtraction(r, view, dataLines(item.views[view])));
    for (const [index, r] of extra.entries()) {
      const [a,b] = knownStation(item,r.b,view)>knownStation(item,r.a,view) ? [r.b,r.a] : [r.a,r.b];
      const start = registry(a), target = registry(b), name = `קו ${index + 1} ב־${NAMES[view]}`;
      const changed = change(r.a, r.b), feature = changed.length === 1 ? `קצה בכיוון ${axisNames[changed[0]]}` : 'שפת פאה המשנה יותר מרכיב אחד';
      const genuine = item.solid.edges.find(e => e.id === r.id);
      const own = { view, feature: [start, target], focus: r.id };
      const facePair = item.solid.faces.filter(face => face.v.some((p, i) =>
        realEdge(r.a, r.b, { a: p, b: face.v[(i + 1) % face.v.length] })));
      const planes = [...new Set(facePair.map(face => {
        const a = face.n.map(Math.abs);
        return a[0] > .999 ? 'פאת צד' : a[1] > .999 ? 'פאה חזיתית' : 'פאה אופקית';
      }))];
      const basis = planes.length >= 2 ? `הקצה נוצר במפגש ${planes.join(' עם ')}.` : 'הקטע מופיע בגבול תחום של אחת הפאות. מחפשים במודל מה נמשך משני עבריו.';
      steps.push(action(chapter, `מזהים את ${name}`, `אתר ${feature}. חפש את שתי תחנות הקצה במבטים המשלימים. מתחילים ב־${start.name}, שהתחנות שלה מזוהות בקלות רבה יותר.`,
        `${basis} ${item.infer}`, 'connect', `מה מצדיק לחפש את היטל הקצה ב־${NAMES[view]}?`,
        'קצה אמיתי של הגוף משאיר היטל כשהוא משנה לפחות רכיב אחד הנשמר במבט', 'שתי פינות באותו מפלס תמיד מחוברות', 'כל קו על הרשת ממשיך עד המסגרת',
        { ...own, type: 'diagnose', clue: genuine && [start.name, target.name] }));
      for (const end of [start, target]) {
        const uv = key(ON_PAGE[view](end.p));
        if (placed.has(uv)) continue;
        for (const [axis, source] of projectAxes[view]) {
          const info = `מתחילים ב־${end.name}${SUB[source]}. קוראים ${axisNames[axis]} מתחנת הרשת התואמת ב־${NAMES[source]}.`;
          const origin = { ...own, end, from: source, axis };
          if (axis === 1) steps.push(action(chapter, `${end.name} · עומק עד 45°`,
            `${info} מותחים קו עזר עד מפגש עם 45°.`,
            'קו העזר הראשון מגיע לאלכסון בתחנה שבה המרחק מהציר שווה למרחק הדרוש במבט השני.', 'miter',
            'איפה עוצרים את קו העזר הראשון?', 'במפגש עם 45°', 'בחיתוך עם קו הגוף הקרוב', 'בקצה האופקי של ציר x',
            { ...origin, type: 'miter-in' }));
          steps.push(action(chapter, `${end.name} · מעבירים ${axisNames[axis]}`,
            axis === 1 ? `מנקודת המפגש עם 45° פונים בניצב לקו הקודם עד אזור ${NAMES[view]}.`
              : `${info} מותחים קו צמד ${axis === 0 ? 'אנכי בדף' : 'אופקי בין חזית לצד'}.`,
            `כל מקום לאורך קו העזר שומר באותו מבט את ${axisNames[axis]}. המידה השנייה תקבע את המיקום לאורך הקו.`,
            axis === 1 ? 'miter' : 'pair', `מאיפה לוקחים את ${axisNames[axis]} עבור ${end.name}?`, NAMES[source], NAMES[view],
            NAMES[VIEWS.find(i => i !== view && i !== source)], { ...origin, type: 'guide' }));
        }
        steps.push(action(chapter, `מסמנים את ${end.name}${SUB[view]}`,
          `מסמנים ${end.name}${SUB[view]} בחיתוך שני קווי העזר.`, 'החיתוך שומר את שני הרכיבים של מבט המטרה באותה נקודה.',
          'locate', 'היכן מסמנים את נקודת היעד?', 'בחיתוך קווי העזר', 'במפגש הראשון עם 45°', 'בקצה של קו הצמד',
          { ...own, end, type: 'mark' }));
        placed.add(uv);
      }
      steps.push(action(chapter, `בודקים נראות של ${pair(start, target)}`,
        r.vis ? 'עוקבים לאורך כיוון המבט. במקטע הזה הקרן מגיעה לקצה.' : 'בודקים בהיטל המשלים איזו פאה נמצאת לפני הקצה על אותה קרן.',
        r.vis ? `קו רציף מציג את הקצה שנראה ב־${NAMES[view]}.` : `הקצה קיים, אבל יש חומר קרוב יותר על קרני ההסתכלות ב־${NAMES[view]}.`,
        'ray', 'איזו נראות מתאימה לקצה במבט המטרה?', r.vis ? 'גלוי · רציף' : 'נסתר · מקווקו',
        r.vis ? 'נסתר · מקווקו' : 'גלוי · רציף', 'מתלכד לנקודה', { ...own, type: 'sight', sight: r }));
      steps.push(action(chapter, `מחברים ${pair(start, target)}`,
        `מצמידים סרגל לשתי התחנות ומשרטטים את ${name} ב${r.vis ? 'קו רציף' : 'קו מקווקו'}.`, basis, 'connect',
        'למה מותר לחבר את שתי התחנות?', 'שתיהן נמצאות על אותו קצה ממשי של הגוף', 'כל שתי נקודות שהועברו חייבות להתחבר', 'הן שתיהן במבט העל',
        { ...own, type: 'stroke', stroke: r }));
    }
  }
  steps.push(action('בדיקה', 'משווים בין המקור, הפריסה והגוף', 'עבור על שלושת המבטים, בדוק יישור, נראות וגבולות פאות. לחץ על קו כדי למצוא אותו במודל.',
    'קו מקביל לכיוון ההטלה מתלכד לנקודה. קו נסתר שחופף לרציף לא מוכפל.',
    'overlap', 'איך יודעים שהשרטוט הושלם?', 'כל קצה מופיע במקום, בסגנון ובמבט שמתחייבים מהגוף', 'כשקווי העזר עבים כמו המתאר', 'כשכל קצה הועתק באותה זווית',
    { type: 'finish' }));
  return steps;
}

function isoPlan(solid, registry, unit = 1) {
  const steps = [action('כיוון ומסגרת', 'ממקמים ראשית וצירים איזומטריים', 'בוחרים לצורך התרגול מבט מלפנים, משמאל ומלמעלה. מציירים +z ב־90°, ‏−x ב־30° ו־−y ב־150° מהאופק ימינה.',
    'התרגיל לא מסמן K. זה כיוון שנבחר להמחשה. הקרניים החיוביות יוצרות 120°, וקצות שיפוע נבנים מרכיבים.',
    'iso-axes', 'מה קובע את הזווית של קצה אלכסוני כללי?', 'קצותיו שנבנו באמצעות רכיבי המידות', 'הזווית שלו בחזית', 'זווית 30° תמיד', { type: 'axes' })];
  const stops = [0, 1, 2].map(i => [...new Set(solid.edges.flatMap(e => [e.a[i], e.b[i]]).map(v => +(v / unit).toFixed(2)))].sort((a, b) => a - b));
  const [W, D, H] = [solid.W, solid.D, solid.H].map(v => +(v / unit).toFixed(2));
  const list = i => stops[i].join(', ');
  const strategy = 'אסטרטגיה: איך ניגשים לאיזומטריה';
  steps.push(
    action(strategy, 'קוראים שלוש מידות כלליות בלבד',
      `מהחזית קוראים את הרוחב הכולל ${W} ואת הגובה הכולל ${H}. מהעל או מהצד קוראים את העומק הכולל ${D}. שלוש המידות האלה קובעות כמה מקום הגוף תופס.`,
      'לפני שמעבירים קו אחד, מחליטים באיזה מקום הגוף יושב. כך הציור לא בורח מהדף וכל נקודה בהמשך נמדדת מתוך מסגרת ידועה.',
      'iso-axes', 'מאיזה מבט קוראים את העומק הכולל?', 'מהעל (Π₁) או מהצד (Π₃)', 'מהחזית (Π₂) בלבד', 'מקו 45° בלבד',
      { type: 'iso-dims', unit }),
    action(strategy, 'מציירים קופסה מקיפה בקו דק',
      'מ־A מעבירים בקו דק את הרוחב לאורך −x ב־30°, את העומק לאורך −y ב־150° ואת הגובה לאורך z ב־90°. משלימים בשלוש המקבילות עד לקופסה שלמה.',
      'הקופסה היא ה״מגרש״ של הגוף. מציירים בה רק מקבילות לשלושת הצירים, ולכן אין צורך למדוד אף זווית נוספת.',
      'iso-box', 'באילו קווים משרטטים את הקופסה?', 'רק במקבילות לשלושת הצירים', 'גם באלכסונים שנמדדים במד זווית', 'רק בקו 45°',
      { type: 'iso-box', unit }),
    action(strategy, 'מסמנים סרגל תחנות על כל ציר',
      `על שלושת קצוות הקופסה היוצאים מ־A מסמנים רק את מקומות השינוי של הגוף. תחנות x: ${list(0)}. תחנות y: ${list(1)}. תחנות z: ${list(2)}. קוראים אותן מהחזית (x,z) ומהעל (x,y).`,
      'כל קודקוד בגוף הוא שלישייה של תחנות (x,y,z). אחרי שהסרגל מוכן, כל נקודה נמצאת בשלוש תנועות מקבילות לצירים, בלי למדוד שוב.',
      'iso-box', 'מה קובע היכן מסמנים תחנה על ציר?', 'המקום שבו הגוף משנה מידה במבטים', 'כל משבצת ברשת', 'אמצע הציר',
      { type: 'iso-ticks', stops, unit }),
    action(strategy, 'קובעים סדר בנייה: מלמטה למעלה',
      '1) הבסיס: מעתיקים את מתאר מבט העל. 2) מעלים כל פינה לגובה שלה לפי החזית. 3) משלימים מפלסים, חריצים ופתחים. 4) בסוף בודקים נראות ומקווקווים מה שמכוסה.',
      'בסדר הזה כל נקודה חדשה נשענת על נקודה שכבר סומנה, והנראות נבדקת רק כשהגוף כבר שלם: מה שגבוה וקרוב לצופה מסתיר מה שמאחוריו.',
      'iso-point', 'מה עושים לפני שמוסיפים מפלס גבוה?', 'מסמנים את הבסיס ואת הפינות שמתחתיו', 'מתחילים מהקצה הגבוה ביותר', 'מקווקווים את כל הקצוות',
      { type: 'iso-ticks', stops, unit }));
  const origin = registry([0, 0, 0]);
  const placed = new Map([[key(origin.p), origin]]);
  const iso = projector(solid).iso('left');
  const spans = new Map();
  for (const e of solid.edges.toSorted((a, b) => Math.min(a.a[2], a.b[2]) - Math.min(b.a[2], b.b[2]))) {
    const chapter = Math.max(e.a[2], e.b[2]) < near ? 'הבסיס' : Math.min(e.a[2], e.b[2]) < near ? 'פינות והגבהים' : 'מפלסים, פאות ופתחים';
    const a = registry(e.a), b = registry(e.b);
    for (const point of [a, b]) {
      if (placed.has(key(point.p))) continue;
      let start = [...placed.values()].sort((a, b) => change(a.p, point.p).length - change(b.p, point.p).length ||
        dist(a.p, point.p) - dist(b.p, point.p))[0];
      for (const axis of change(start.p, point.p)) {
        const p = start.p.map((x, i) => i === axis ? point.p[i] : x), end = registry(p);
        const dir = signedAxis(solid, 'left', start.p, p), from = axis === 2 ? 'front' : 'top';
        const guide = { a: start, b: end, axis, from };
        const explain = `ב־${NAMES[from]} מודדים את הפרש ${axisNames[axis]} בין שתי התחנות. מצמידים את המחוגה ל־${start.name} ומעבירים במקביל ל־${dir}.`;
        steps.push(action(chapter, `${end.name} · העברת ${axisNames[axis]}`, explain,
          `תנועה במקביל ל־${'xyz'[axis]} משאירה את שני הרכיבים האחרים קבועים. קו ההעברה דק.`,
          'iso-point', `איזה מבט שומר יחד ${axis === 2 ? 'רוחב וגובה' : 'רוחב ועומק'} וממנו קוראים כאן את ${axisNames[axis]}?`,
          NAMES[from], NAMES[axis === 2 ? 'top' : 'front'], NAMES.side,
          { type: 'iso-guide', guide, end, feature: [start], focus: e.id }));
        steps.push(action(chapter, `סימון ${end.name}`, `מסמנים את ${end.name} בקצה ההפרש שהועבר מ־${start.name}.`,
          'נקודת ההתחלה, הציר והמרחק קובעים יחד תחנה יחידה. בודקים אותה באותן תחנות בהיטלים.',
          'iso-point', 'איפה מסמנים את היעד?', 'בקצה המידה על הציר המסומן', 'בקיפול שבין הלוחות', 'בפינה הקרובה ביותר במבט המקור',
          { type: 'iso-mark', guide, end, feature: [start, end], focus: e.id }));
        start = end; placed.set(key(p), end);
      }
    }
    const visible = edgeRuns(solid, e, iso, kEye('left'));
    spans.set(e.id, visible);
    const count = change(a.p, b.p).length;
    const classification = visible.every(r => !r.vis) ? 'נסתר לכל אורכו' : visible.every(r => r.vis) ? 'גלוי לכל אורכו' : 'גלוי בחלקו';
    steps.push(action(chapter, `קצה ${pair(a, b)}`,
      `מצמידים סרגל ל־${pair(a, b)}. ${classification}. בשרטוט הנקי מדגישים את החלקים הגלויים.`,
      count === 1 ? 'שתי הפינות שייכות לאותו קצה ונבדלות ברכיב אחד. ההיטל האיזומטרי של הקצה מקביל לציר הזה.'
        : 'הקצה נוצר מחיבור הפינות. זווית ההיטל נקבעת מהרכיבים שהעברנו.',
      count === 1 ? 'ray' : 'iso-slope', 'כיצד ייראה הקצה מכיוון המבט שנבחר?', classification,
      ...['גלוי לכל אורכו', 'נסתר לכל אורכו', 'גלוי בחלקו'].filter(x => x !== classification),
      { type: 'iso-stroke', isoEdge: e.id, feature: [a, b], focus: e.id }));
  }
  steps.push(action('בדיקה', 'שרטוט איזומטרי נקי', 'מסירים קווי עזר ומשווים את האיזומטריה למקור, למודל ולפריסה.',
    'קצוות מקבילים לאותו ציר בגוף נשארים מקבילים. קו לא צירי נבדק דרך שתי פינות.', 'iso-slope',
    'מה בודקים קודם אם אלכסון נראה בזווית שונה מהחזית?', 'את שתי נקודות הקצה לפי רוחב, עומק וגובה', 'אם זווית הצירים היא 45°', 'את אורך הקו על הדף בלבד',
    { type: 'finish' }));
  return { steps, spans };
}

function rayPart(solid, p, name) {
  return isHidden(solid, p, VIEW_EYE[name]);
}



// Plain-language description of one pyramid/pocket edge (what it looks like in Π₂ and Π₁); only words the lesson, the geometry stays in the model.
export function describeEdge(e, c = 25) {
  const [a, b] = [e.a, e.b], same = (i) => Math.abs(a[i] - b[i]) < 1e-6;
  const lr = v => v > c + 1e-6 ? 'ימנית' : v < c - 1e-6 ? 'שמאלית' : '';
  const fb = v => v > c + 1e-6 ? 'אחורית' : v < c - 1e-6 ? 'קדמית' : '';
  const corner = p => `${lr(p[0])}־${fb(p[1])}`;
  const outer = p => Math.abs(p[0] - c) > 20 || Math.abs(p[1] - c) > 20;
  if (same(2) && a[2] === 0 && outer(a) && outer(b)) {
    if (same(1)) return { kind: 'base', name: `שפת הבסיס ה${fb(a[1])}ית`.replace('ית', ''), side: fb(a[1]), front: 'הקו האופקי בתחתית המשולש', top: `צלע ה${fb(a[1])} של הריבוע החיצוני` };
    return { kind: 'base', name: `שפת הבסיס ה${lr(a[0])}`, side: lr(a[0]), front: `נקודה אחת בקצה ה${lr(a[0])} של התחתית (הצלע מוטלת לעומק)`, top: `צלע ה${lr(a[0])} של הריבוע החיצוני` };
  }
  const apex = [a, b].find(p => p[2] > 50), foot = [a, b].find(p => p !== apex);
  if (apex && foot) return { kind: 'slant', name: `צלע צד ${corner(foot)}`, front: `צלע המשולש ה${lr(foot[0])} (הקדמית והאחורית מתלכדות בחזית)`, top: `האלכסון מהפינה ה${corner(foot)} אל מרכז הריבוע` };
  if (same(0) && same(1)) return { kind: 'pocket-vertical', name: `קצה אנכי של הכיס בפינה ה${corner(a)}`, front: `הקו האנכי ה${lr(a[0])} של הכיס (הקצה הקדמי והאחורי מתלכדים)`, top: `הפינה ה${corner(a)} של הריבוע הפנימי` };
  if (a[2] > 1) return { kind: 'pocket-ceiling', name: 'קצה של תקרת הכיס', front: 'הקו האופקי העליון של הכיס', top: 'צלע של הריבוע הפנימי' };
  return { kind: 'pocket-floor', name: 'קצה של פתח הכיס בבסיס', front: 'על קו הבסיס', top: 'צלע של הריבוע הפנימי' };
}

function discoverySteps(item) {
  const pocket = item.slide === 13;
  const T = (see, sign, unknown, law, why, draw, check, similar) => ({ see, sign, unknown, law, why, draw, check, similar });
  const ch = n => n;
  const steps = [
    action('1 · הבנת הנתון', 'מה נתון בשרטוט?', 'מסתכלים רק על מה שמצויר: חזית (משולש), על (ריבוע עם אלכסונים), ועקבת A–A בחזית עם חצים. אין מבט צד.',
      'כל מסקנה בהמשך צריכה להתבסס על מה שמצויר או על שלב שכבר בנינו. לפני שמחפשים נקודות, צריך לדעת מה אפשר ללמוד מהנתון.',
      'coordinates', 'איזה מבטים נתונים?', 'חזית ועל, בלי מבט צד', 'חזית, על וצד', 'רק על',
      { type: 'diagnose', view: 'front', teach: T('משולש בחזית, ריבוע עם אלכסונים בעל, ועקבה נטויה עם חצים.', 'אלכסוני הריבוע בעל מצביעים על פירמידה ישרה ומרובעת.', 'מה בדיוק A–A חותך, וכמה נקודות יתקבלו.', 'כל מבט שומר שני רכיבים (Π₂: x,z · Π₁: x,y).', 'ההיטלים הניצבים מפשטים כל נקודה לשני ערכים.', 'כלום עדיין.', 'האם אתם יכולים להסביר מה נראה בכל מבט בלי להסתכל על הפתרון?', 'בכל תרגיל מתחילים ברישום מה נתון ומה חסר.') }),
    action('2 · זיהוי המישור', 'מה העקבה אומרת על המישור?', 'העקבה היא קו נטוי בחזית. במבט העל אין קו כזה.',
      'מישור שנראה כקו בהיטל ניצב ללוח ההיטל הזה. לכן A–A ניצב לחזית. הוא נטוי ביחס לשני הלוחות האחרים, ולכן לא נראה בהם כקו.',
      'plane-line', 'מה אומר הקו הנטוי בחזית?', 'המישור ניצב לחזית', 'המישור מקביל לחזית', 'המישור אופקי',
      { type: 'diagnose', view: 'front', teach: T('עקבה נטויה בחזית.', 'קו בחזית = מישור ניצב ל־Π₂.', 'נטייתו ביחס ל־Π₁ אינה אופקית.', 'פאה (או מישור) נראית כשפה אם כיוון ההטלה בתוכה.', 'כיוון ההסתכלות על Π₂ נמצא במישור A–A.', 'מדגישים את העקבה.', 'האם העקבה אופקית או אנכית? אם לא, המישור נטוי.', 'כל חתך שמצויר בקו בחזית.') }),
    action('3 · גילוי נקודות החיתוך', 'אילו צלעות העקבה חוצה בחזית?', 'עוברים בחזית משמאל לימין לאורך העקבה ושואלים בכל צלע אם העקבה פוגשת אותה: קודם שפת הבסיס, אחר כך קו מקווקו של הכיס, אחר כך קו מקווקו שני, ולבסוף צלע הפירמידה הימנית. הצלע השמאלית של המשולש אינה נחתכת.',
      'נקודת חיתוך חייבת להיות על צלע אמיתית של הגוף. המקום שבו העקבה חוצה קו בחזית הוא רק המועמד לנקודה.',
      'cut-edge', 'האם העקבה פוגשת את הצלע השמאלית של המשולש?', 'לא, היא עוברת מימינה אליה', 'כן, בגובה האמצעי', 'כן, בפסגה',
      { type: 'diagnose', view: 'front', teach: T('ארבע חציות בחזית: בסיס, שני קווים מקווקוים, צלע ימנית.', 'כל חציה היא נקודה במרחב (או שתיים).', 'מי נמצא בחציה: איזו צלע ובאיזה עומק.', 'נקודת חיתוך נמצאת על צלע של הגוף.', 'המישור הוא אחד, והצלע נחתכת אם הם נפגשים.', 'ממספרים כל חציה.', 'הצלע השמאלית לא נחתכת.', 'בכל חתך בודקים כל צלע.') }),
    action('3 · גילוי נקודות החיתוך', 'שתי צלעות שמתלכדות בחזית', 'בחזית שתי צלעות של הפירמידה (קדמית ואחורית) מצוירות כקו אחד, וכך גם שתי שפות הבסיס. לכן החציה אחת, אך הנקודות שתיים.',
      'בהיטל, קטע המקביל לכיוון ההסתכלות מצטמצם לנקודה, וצלעות סימטריות יכולות להתלכד. רק מבט העל יכול להפריד ביניהן לפי העומק.',
      'perpendicular', 'כמה נקודות מקבלים כשחציה אחת בחזית מכסה שתי צלעות?', 'שתיים, בעומקים שונים', 'אחת', 'אפס',
      { type: 'diagnose', view: 'top', teach: T('חציה אחת בחזית על קו שמכסה שתי צלעות.', 'הפירמידה סימטרית סביב מישור החזית.', 'העומק של כל אחת מהנקודות.', 'צלע ניצבת ללוח נראית נקודה, ושתי צלעות סימטריות מתלכדות.', 'שני כיווני העומק נבדלים בסימן y.', 'לא מוחקים נקודה: מסמנים שתיים.', 'בעל שתי הצלעות נראות במקומות שונים.', 'בכל גוף סימטרי מול לוח.') }),
  ];
  if (pocket) steps.push(action('3 · גילוי נקודות החיתוך', 'מה מצביעים המקווקווים? חומר או חלל', 'במבט העל מרובע מקווקו קטן במרכז, ובחזית מלבן מקווקו. קווים מקווקווים הם קצוות מוסתרים. כאן הם יוצרים חלל מרובע, פתוח בבסיס, שתקרתו מתחת לפסגה.',
    'גבול חומר שייך לגוף ומקווקוו בחתך. גבול חלל מופיע כמקווקו בהיטל ואינו חומר. מישור שחוצה את הכיס לפני התקרה חותך גם את דפנות הכיס, ולכן יתקבל חור בחתך.',
    'section', 'מה קורה לחתך כשהעקבה עוברת בתוך הכיס?', 'מתקבלת לולאה פנימית שהיא חלל', 'החתך הופך לקו', 'אין שינוי',
    { type: 'diagnose', view: 'front', teach: T('מלבן מקווקו בחזית וריבוע מקווקו בעל.', 'מקווקו = קצה מוסתר.', 'האם הכיס פתוח למעלה או למטה: לפי הנתון הוא נסגר בתקרה ופתוח בבסיס [השלמה].', 'חתך במישור חוצה את כל מה שהוא פוגש.', 'כל פאה פנימית נחתכת.', 'עוד לא מציירים.', 'העקבה עוברת בתוך המלבן המקווקו, ולכן יש נקודות פנימיות.', 'כל גוף עם חלל מוסתר.') }));
  steps.push(action('3 · גילוי נקודות החיתוך', 'תחזית: כמה נקודות צפויות?', pocket ? 'לפני שמסמנים: ארבע נקודות במעטפת (שתי חציות של הבסיס והצלע), ועוד ארבע על דפנות הכיס. נבדוק את התחזית בשלבים הבאים.' : 'לפני שמסמנים: נקודה על כל צלע שהעקבה פוגשת, כשחציה אחת בחזית יכולה להיות שתי נקודות.',
    'התחזית נשענת רק על מה שקראנו עד עכשיו. אם בהמשך נמצא נקודה שלא חזינו, חוזרים לבדוק מה פספסנו.',
    'cut-edge', 'כמה נקודות חיתוך חזינו?', pocket ? '4 במעטפת ו־4 בכיס' : 'שתיים או יותר, לפי הצלעות', '4 בלבד', '2 בלבד',
    { type: 'diagnose', view: 'top', teach: T('ספירת חציות והתלכדויות.', 'חציה אחת בחזית יכולה להיות שתי נקודות.', 'המיקום המדויק של כל נקודה.', 'נקודה אחת לכל צלע חותכת.', 'כל צלע פוגשת את המישור פעם אחת.', 'כלום.', 'ספרו חציות וכפלו בהתלכדויות.', 'כל חתך אחר.') }));
  return steps;
}

function cutPlan(item, solid, cut, rings) {
  const outline = 'קו החיתוך';
  const chapter = 'עקבת A–A בחזית';
  const steps = discoverySteps(item);
  const registry = new Map();
  let index = 0;
  const annotations = rings.map(ring => ring.map(p => {
    const q = { name: String(++index), p };
    registry.set(key(p), q);
    return q;
  }));
  for (const [i, points] of annotations.entries()) {
    const part = i ? 'גבול החלל' : 'מעטפת';
    for (const end of points) {
      const edge = solid.edges.find(e => realEdge(end.p, end.p, e));
      const detail = { end, focus: edge?.id, feature: [end], view: 'top' };
      const xz = NAMES.front, depth = NAMES.top;
      const stem = `נקודה ${end.name} על ${part}`;
      steps.push(action(outline, `${stem} · זיהוי הצלע`,
        edge ? (() => { const d = describeEdge(edge); return `זו הצלע: ${d.name}. ב־${xz} היא מצוירת כ${d.front}, ובנקודה שבה A–A חוצה את הקו הזה נמצאת ${end.name}₂. ב־${depth} אותה צלע היא ${d.top}. במודל הצלע מודגשת.`; })()
          : `מחפשים ב־${xz} את מפגש A–A עם היטל הצלע או עם שפת הבסיס. ב־${depth} מאתרים את אותה צלע לפי תחנותיה.`,
        'כאשר כמה צלעות מתלכדות בחזית, לאותו מפגש יהיו כמה עומקים. במבט העל עוקבים לאורך כל צלע בנפרד.',
        'cut-edge', 'מה עדיין צריך לדעת אם שתי צלעות חולקות מפגש בחזית?', 'את העומק של כל צלע במבט העל', 'את גובה הקודקוד בלבד', 'את אורך המחוגה על האלכסון',
        { ...detail, type: 'cut-identify' }));
      steps.push(action(outline, `${end.name} · קו צמד מ־Π₂ ל־Π₁`,
        'מורידים אנך ממפגש העקבה והצלע ב־Π₂ אל Π₁. עוצרים ליד ההיטל של אותה צלע.',
        'בשני המבטים x נשמר. אותו אנך מגיע לכל עומק מתאים.',
        'pair', 'איזה מרחק נשאר קבוע לאורך קו הצמד הזה?', 'תחנת הרוחב x', 'גובה z', 'המרחק לאורך A–A',
        { ...detail, type: 'cut-guide', from: 'front', axis: 0 }));
      steps.push(action(outline, `מסמנים את ${end.name}₁`,
        'מסמנים את נקודת המפגש של קו הצמד עם הצלע התואמת בעל.',
        'חיתוך הצלע וקו הצמד קובע עומק. אם היטל הצלע עצמו מתלכד עם קו הצמד, משתמשים בתחנה לאורך הצלע לפי היחס בין הגבהים בחזית.',
        'locate', 'איזה נתון קובע באיזה עומק מסמנים?', 'הצלע התואמת ב־Π₁ או יחס החלוקה לאורך הצלע אם יש חפיפה', 'כיוון החץ בלבד', 'הגובה בלבד',
        { ...detail, type: 'cut-mark' }));
    }
    for (const [j, a] of points.entries()) {
      const b = points[(j + 1) % points.length], p = lerp(a.p, b.p, .5);
      const segs = runs(solid, { a: a.p, b: b.p, id: `cut-${a.name}` }, VIEW_EYE.top);
      const cutStroke = { a: a.p, b: b.p, vis: segs.some(r => r.vis), runs: segs, id: `cut-${a.name}` };
      steps.push(action(outline, `מחברים ${pair(a, b)} על ${part}`,
        'מחברים את שתי נקודות החיתוך השכנות על אותה פאה. ' + (segs.some(r => !r.vis)
          ? 'חלק מהקטע נמצא מתחת לפאה אחרת: כשמסתכלים מלמעלה (החץ), קרן ההסתכלות פוגשת קודם את הפאה המסומנת, ולכן הקטע הזה נסתר ומצויר מקווקו. שאר הקטע גלוי ומצויר רציף.'
          : 'כל הקטע נמצא על פאה שרואים ישירות מלמעלה, ולכן הוא גלוי ומצויר רציף.'),
        'מישור חותך פאה מישורית לאורך ישר. ממשיכים לפאה הבאה רק בנקודת מעבר על קצה משותף.',
        'intersection', 'אילו נקודות אפשר לחבר בחתך?', 'שתי נקודות חיתוך של אותה פאה לאורך גבול החומר', 'כל שתי נקודות עם אותו x', 'כל שתי נקודות של החלל והמעטפת',
        { type: 'cut-stroke', cutStroke, feature: [a, b], view: 'top', sight: (h => h ? { a: h.a, b: h.b, view: 'top' } : undefined)(segs.find(r => !r.vis)) }));
    }
  }
  if (item.slide === 12) {
    const chapter = 'העברת קו החיתוך לצד';
    for (const end of annotations[0]) {
      const base = { end, feature: [end], view: 'side' };
      steps.push(action(chapter, `${end.name} · עומק עד 45°`,
        'מושכים אופקי מתחנת החיתוך שסומנה ב־Π₁ אל האלכסון של 45°.',
        'אותו עומק צריך להופיע ב־Π₃. הפנייה שומרת את המרחק הניצב מקו הציר.',
        'miter', 'מה קוראים במבט העל?', 'את עומק נקודת החיתוך', 'את גובה העקבה', 'את זווית הפאה',
        { ...base, from: 'top', axis: 1, type: 'miter-in' }));
      steps.push(action(chapter, `${end.name} · מעבירים את תחנת העומק`,
        'מהמפגש עם 45° מעלים אנך עד חלון מבט הצד.',
        'האנך קובע את התחנה האופקית של ההיטל הצדדי.',
        'miter', 'באיזה כיוון ממשיכים אחרי המפגש עם 45°?', 'באנך לתוך מבט הצד', 'לאורך האלכסון', 'ישירות שמאלה אל החזית',
        { ...base, from: 'top', axis: 1, type: 'guide' }));
      steps.push(action(chapter, `${end.name} · מעבירים גובה מהחזית`,
        'ממפגש העקבה והצלע בחזית מותחים אופקי לעבר מבט הצד.',
        'Π₂ ו־Π₃ שומרים אותו גובה. האופקי מקבע ערך זה בכל עומק.',
        'pair', 'איזה רכיב נשמר על האופקי?', 'גובה z', 'עומק y', 'רוחב x',
        { ...base, from: 'front', axis: 2, type: 'guide' }));
      steps.push(action(chapter, `מסמנים את ${end.name}₃`,
        'מציבים נקודה בחיתוך קו הגובה עם אנך העומק.',
        'חיתוך אחד שומר את שני הערכים של אותה נקודה.',
        'third', 'מה קובע את הנקודה ב־Π₃?', 'עומק וגובה של אותה נקודה', 'רוחב וגובה', 'רוחב ועומק',
        { ...base, type: 'mark' }));
    }
    for (const [j, a] of annotations[0].entries()) {
      const b = annotations[0][(j+1) % annotations[0].length], p = lerp(a.p,b.p,.5);
      const vis = !rayPart(solid,p,'side');
      steps.push(action(chapter, `מחברים ${pair(a,b)} במבט הצד`,
        `מצמידים סרגל ל־${a.name}₃ ול־${b.name}₃. מסמנים את הקטע ${vis ? 'בקו רציף' : 'בקו מקווקו'}.`,
        'אלה קצות החיתוך של אותה פאה. בודקים נראות בקרניים ניצבות ללוח הצד.',
        'ray', 'לפי מה בודקים נראות ב־Π₃?', 'לפי החומר שבין הצופה לקצה על קרן הצד', 'לפי סגנון הקו במבט העל', 'לפי הנטייה של A–A בחזית',
        { type: 'cut-stroke', cutStroke: { a:a.p, b:b.p, vis, runs: runs(solid,{a:a.p,b:b.p,id:`side-cut-${a.name}`},VIEW_EYE.side), id:`side-cut-${a.name}` }, feature:[a,b], view:'side' }));
    }
  }
  const extremes = annotations[0].toSorted((a,b) => toTrueSize(cut,a.p)[0]-toTrueSize(cut,b.p)[0]);
  const frontA = extremes[0], frontB = extremes.at(-1);
  steps.push(action('עקבת A–A בחזית', 'מדגישים את תחום החיתוך ב־Π₂',
    'מסמנים על העקבה את התחום שבין שני מפגשי המעטפת הקיצוניים.',
    'כל נקודת חתך מונחת במישור שמופיע כשפה בחזית. לכן כל קווי החתך בחזית מתלכדים על העקבה.',
    'plane-line', 'למה לא נוצר מצולע מלא ב־Π₂?', 'כיוון ההטלה נמצא בתוך מישור החיתוך', 'המישור אופקי תמיד', 'גודל אמיתי מתקבל בחזית תמיד',
    { type:'cut-stroke', cutStroke:{a:frontA.p,b:frontB.p,vis:true,id:'front-cut'}, feature:[frontA,frontB], view:'front' }));
  for (const points of annotations) {
    for (const end of points) {
      steps.push(action('גודל אמיתי A–A', `${end.name} · ממקמים לאורך A–A`,
        'מניחים ציר עזר מקביל לעקבה A–A. מעתיקים לאורך הציר את התחנה של הנקודה, כפי שנמדדה לאורך העקבה ב־Π₂.',
        'העקבה שוכנת במישור החזית. לכן השינוי לאורך העקבה הוא רכיב באורך אמיתי, גם כשהמרחק המרחבי בין שתי נקודות כולל עומק.',
        'true-size', 'מה מעתיקים לאורך ציר העזר?', 'התחנה לאורך עקבת המישור בחזית', 'את העומק מעל', 'את אורך צלע הפירמידה',
        { type: 'true-u', end, feature: [end] }));
      steps.push(action('גודל אמיתי A–A', `${end.name} · מוסיפים עומק מהעל`,
        'דרך תחנת A–A שרטט אנך לציר העזר. העבר לתוכו את העומק מ־Π₁ מאותו קו ייחוס ובצד המתאים.',
        'כיוון העומק שוכן במישור A–A וניצב לכיוונה של העקבה. שני הרכיבים נשמרים על לוח עזר מקביל למישור החתך.',
        'true-size', 'באיזה כיוון מעבירים את העומק בגודל האמיתי?', 'בניצב לעקבת A–A', 'לאורך העקבה', 'ב־45° בין הצירים',
        { type: 'true-v', end, feature: [end] }));
      steps.push(action('גודל אמיתי A–A', `מסמנים את תחנת ${end.name} בחתך`,
        'סמן נקודה יחידה בקצה מרחק העומק שהועתק. השווה לסימון ב־Π₁ וב־Π₂.',
        'כעת הוצבו שני הרכיבים של הנקודה במערכת צירים בתוך מישור החתך.',
        'locate', 'מה מאפשר לקבע את נקודת החתך בגודל אמיתי?', 'תחנה על A–A והעומק של אותה נקודה', 'הרוחב מהחזית לבדו', 'הזווית של הצלע בעל',
        { type: 'true-mark', end, feature: [end] }));
    }
    for (const [j, a] of points.entries()) {
      const b = points[(j + 1) % points.length];
      steps.push(action('גודל אמיתי A–A', `גבול החתך ${pair(a, b)}`,
        'מצמידים סרגל לזוג התחנות ומשרטטים את גבול החומר בגודל אמיתי.',
        'אותן שתי נקודות כבר זוהו על פאה משותפת. הגודל נשמר כי לוח העזר מקביל למישור החתך.',
        'true-size', 'מה משמר את הצורה והמידות?', 'לוח עזר מקביל למישור', 'הגדלת השרטוט בעל', 'העתקת הזווית מהחזית',
        { type: 'true-stroke', trueStroke: [a, b], feature: [a, b] }));
    }
  }
  steps.push(action('בדיקה', 'מסמנים את שטח החומר', 'מסרטטים קווים אלכסוניים דקים בשטח שעובר בו המישור דרך חומר. משאירים חלל ללא מילוי.',
    'החתך מציג את חיתוך הגוף עם המישור. אם המישור חוצה חלל, מופיעה לולאה פנימית.',
    'section', 'היכן מותר לקווקו את החתך?', 'רק בתוך חומר שהמישור חוצה', 'בכל השטח בין הקצוות החיצוניים', 'רק בתוך החלל',
    { type: 'true-finish' }));
  const pointTypes = ['cut-identify', 'cut-guide', 'cut-mark'];
  const bridge = action('5 · הבנת החלפת לוחות', 'עוברים להחלפת לוחות: מסלול הלימוד בלשונית ״החלפת לוחות״',
    'מכאן ממשיכים בלשונית ״החלפת לוחות״: 14 פעולות שבהן בונים את החתך בגודל אמיתי עם ציר עזר, ניצבים ומחוגה, בקנה מידה אחד. בלשונית הזאת נשארים הצעדים הקצרים של הגודל האמיתי בחלונית הצד כסיכום.',
    'החתך נטוי ל־Π₂ ולכן אי אפשר למדוד אותו בהיטלים הנתונים.', 'true-size', 'איפה בונים את הגודל האמיתי בשיטת המרצה?', 'בלוח עזר מקביל לעקבה', 'בחזית', 'בעל',
    { type: 'plate-bridge' });
  const idx = steps.findIndex(x => x.chapter === 'גודל אמיתי A–A');
  steps.splice(idx, 0, bridge);
  for (const x of steps) {
    if (/^\d · /.test(x.chapter)) continue;
    if (pointTypes.includes(x.type)) x.chapter = '3 · גילוי נקודות החיתוך';
    else if (x.chapter === 'גודל אמיתי A–A') x.chapter = '6 · בניית הגודל האמיתי';
    else if (x.chapter === 'בדיקה') x.chapter = '7 · בדיקה סופית';
    else x.chapter = '4 · בניית החתך בהיטלים';
  }
  return steps;
}

function figurePlan(item) {
  return [
    action('קריאת האיור', 'מזהים את מישור החיתוך ואת החץ', item.clue, item.infer, 'cut-view',
      'מה קובע מאיזה צד רואים את החתך?', 'החצים ליד סימון מישור החיתוך', 'צפיפות הקווים בתוך החומר', 'כיוון צלע הגוף הארוכה', { type: 'diagnose' }),
    action('בדיקת גוף', 'מפרידים את החומר שלפני מישור החיתוך', 'הפעל חתך זמני והשווה את הגוף השלם לתוצאה. עקוב אחרי מעבר החלל דרך השטח שמישור החיתוך פוגש.',
      item.infer, 'ray', 'מה ייווצר במקום שבו המישור עובר בחלל?', 'שטח ריק בתוך החתך או בין גבולות החומר', 'קו מילוי של חומר', 'פתח חדש בגוף המקורי',
      { type: 'example-cut' }),
    action('קריאת התוצאה', 'קוראים את השטח המקווקו', 'השווה את חתך המקור לשטח שמוצג במבט הניצב של הדגם הסכמטי. בדוק איזה קו הוא שפה ואיזה קו הוא מילוי.',
      'קווקוו חתך מזהה חומר שנחתך. קו גלוי במבט עשוי להראות גם פרט מעבר למישור.',
      'cut-view', 'מה מייצגים פסי החתך?', 'את החומר שנוגע במישור החיתוך', 'את עומק הקדח', 'כל קצה שמוסתר מאחורי הגוף', { type: 'example-finish' }),
  ];
}

function namePoints() {
  const names = new Map();
  let i = 0;
  return p => {
    const id = key(p);
    if (!names.has(id)) {
      const n = i++;
      names.set(id, { p, name: n < 26 ? String.fromCharCode(65 + n) : `P${n - 25}` });
    }
    return names.get(id);
  };
}

const cache = new Map();
export function lectureEntry(id, alternative = false) {
  const item = ITEMS.find(item => item.id === id) ?? ITEMS[0];
  const cacheKey = item.id + Number(alternative);
  if (cache.has(cacheKey)) return cache.get(cacheKey);
  let result;
  if (item.kind === 'block') {
    const choices = candidatesFor(item);
    const take = Math.min(choices.length - 1, alternative ? 1 : 0);
    const solid = blockSolid(item, choices[take].cells), seen = getViews(solid), registry = namePoints();
    registry([0, 0, 0]);
    const steps = blockProjectionPlan({ ...item, solid }, seen, registry);
    const iso = isoPlan(solid, registry, SCALE);
    result = { ...item, solid, seen, steps, iso, alternatives: choices.length,
      firstBranch: choices[0].cells.length, currentBranch: choices[take].cells.length };
  } else if (item.kind === 'cut') {
    const { solid, cut } = pyramid(item.slide === 13), rings = sectionRings(solid, cut), seen = getViews(solid);
    result = { ...item, solid, cut, rings, seen, plate: plateSteps(), steps: cutPlan(item, solid, cut, rings),
      iso: isoPlan(solid, namePoints()) };
  } else {
    const { solid, cut, alternateCut } = sectionExample(item.id);
    result = { ...item, solid, cut, alternateCut, rings: sectionRings(solid, cut), steps: figurePlan(item) };
  }
  cache.set(cacheKey, result);
  return result;
}

export const CHAPTER_NOTES = {
  '1 · הבנת הנתון': ['רשמנו אילו מבטים נתונים.', 'מה בדיוק A–A.'],
  '2 · זיהוי המישור': ['A–A ניצב לחזית כי הוא נראה כקו.', 'אילו צלעות הוא חותך.'],
  '3 · גילוי נקודות החיתוך': ['המישור, הצלעות הנחתכות, ההתלכדויות והכיס.', 'המיקום המדויק של כל נקודה במבט העל.'],
  '4 · בניית החתך בהיטלים': ['כל נקודות החיתוך מסומנות בחזית ובעל.', 'הצורה האמיתית: ההיטלים מעוותים.'],
  '5 · הבנת החלפת לוחות': ['החתך נטוי ולכן ההיטלים אינם גודל אמיתי.', 'איך בונים לוח מקביל לחתך.'],
  '6 · בניית הגודל האמיתי': ['לוח עזר מקביל, ציר עזר ומיקומים לאורך A–A.', 'העומקים והחיבורים.'],
  '7 · בדיקה סופית': ['הצורה בנויה בגודל אמיתי.', 'בדיקת עקביות מול החזית והעל.'],
};
