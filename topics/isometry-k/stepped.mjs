import { cellFaces, solidFromFaces } from '../../core/solid-faces.mjs';
import { SOURCES, VIEW_CAM, POINT, stage, isoStage, axesStep, cleanIso, question, T } from '../lesson-data.mjs';

const unit = 0.4;
const p = (x, d, z) => [x * unit, d * unit, z * unit];
const W = 201, D = 205, H = 194;
const xStep = 93, shoulder = 53, deck = 98, xLip = 38, xCrown = 63, xEnd = 143;
const zLip = 134, zBevel = 151, shelf = 168;
const dCap0 = 48, dCap1 = 155, dPocket0 = 78, dPocket1 = 125;
const dRamp0 = 60, dRamp1 = 142, xRamp = xLip;
const slot = { left: 54, mouthLeft: 81, mouthRight: 130, right: 156, roof: 27 };
const level = value => () => value;
const cap = x => zBevel + (x - xLip) * (H - zBevel) / (xCrown - xLip);
const xShelf = xLip + (shelf - zBevel) * (xCrown - xLip) / (H - zBevel);
const leftSlot = x => slot.roof * (slot.mouthLeft - x) / (slot.mouthLeft - slot.left);
const rightSlot = x => slot.roof * (x - slot.mouthRight) / (slot.right - slot.mouthRight);
const between = (a, n, b) => a < n && n < b;
const xStops = [0, xLip, xShelf, slot.left, xCrown, slot.mouthLeft, xStep, slot.mouthRight, xEnd, slot.right, W];
const dStops = [0, dCap0, dRamp0, dPocket0, dPocket1, dRamp1, dCap1, D];
const interval = (bottom, top, part) => ({ bottom, top, part });
const raw = cellFaces(xStops, dStops, (x, d) => {
  const ramp = x < xRamp && between(dRamp0, d, dRamp1);
  const baseTop = ramp ? u => shoulder * u / xRamp : level(x < xStep ? shoulder : deck);
  const baseAt = (top, part = 'base') => {
    if (!between(slot.left, x, slot.right)) return [interval(level(0), top, part)];
    const roof = interval(level(slot.roof), top, part);
    if (x < slot.mouthLeft) return [interval(level(0), leftSlot, 'notch'), roof];
    if (x > slot.mouthRight) return [interval(level(0), rightSlot, 'notch'), roof];
    return [roof];
  };
  if (!between(xLip, x, xEnd) || !between(dCap0, d, dCap1)) return baseAt(baseTop);
  const upper = between(dPocket0, d, dPocket1) && x >= xShelf ? level(shelf)
    : x < xCrown ? cap : level(H);
  if (x >= xStep) return baseAt(upper, 'cap');
  return [...baseAt(baseTop), interval(level(zLip), upper, 'cap')];
});

const eps = 1e-6;
function partOf({ a, b }) {
  const x = (a[0] + b[0]) / (2 * unit), d = (a[1] + b[1]) / (2 * unit), z = (a[2] + b[2]) / (2 * unit);
  if (z <= slot.roof && x >= slot.left - eps && x <= slot.right + eps) return 'slot';
  if (x <= xRamp + eps && d >= dRamp0 - eps && d <= dRamp1 + eps && z <= shoulder) return 'ramp';
  if (z > deck + eps) return z >= shelf - eps && d >= dPocket0 - eps && d <= dPocket1 + eps ? 'pocket' : 'cap';
  return 'base';
}
export const solid = solidFromFaces({ W: W * unit, D: D * unit, H: H * unit },
  raw.map(({ v, part }) => ({ v: v.map(q => p(...q)), part: part === 'cap' ? 'rib' : part })), partOf);
export const PART_NAMES = { base: 'בסיס מדורג', slot: 'תעלת זנב־יונה', ramp: 'שיפוע שמאלי', cap: 'ראש מדורג', pocket: 'כיס עליון' };
const edges = (...parts) => solid.edges.filter(e => parts.includes(e.part)).map(e => e.id);
const A = p(0, 0, 0), B = p(W, D, 0), Ramp = p(xRamp, dRamp0, shoulder);
const P = p(xCrown, dCap0, H), Q = p(xEnd, dPocket0, shelf), F = p(slot.mouthLeft, D, 0);
export const isoPoints = {
  cuts: [POINT('F', F), POINT('M', Ramp)],
  cap: [POINT('P', P)],
  pocket: [POINT('Q', Q)],
};

export const PROJECTIONS = [
  stage('datum', 'פריסה מ־A וקו 45°', {
    points: [POINT('A', A)], what: 'מסמנים את A₁ בקצה השמאלי הקדמי במבט העל ואת A₂ בתחתית החזית. ממשיכים אופקי מ־A₂ ומעבירים את העומק של A₁ דרך 45° ימינה־למטה.',
    why: 'ב־Π₃ צריך עומק וגובה. הקו האופקי שומר גובה והאנך מחיתוך 45° שומר עומק.',
    source: 'גובה מ־Π₂, עומק מ־Π₁. מעל קו x₁₂ נמצאת החזית, ולמטה ממנו נמצא מבט העל.',
    next: 'מסמנים את הקצה האחורי ואת גובה הבסיס ליצירת מסגרת.', mistake: 'למדוד את אורך האלכסון. 45° רק מחליף את כיוון המדידה על הדף.',
    quiz: question('מה קובע את גובה A₃?', 'האופקי מ־A₂', 'האנך מ־A₁', 'זווית K', 'האופקי של A₂ שומר בדיוק אותו גובה.'),
  }),
  stage('base-profile', 'הבסיס המדורג במבט צד', {
    points: [POINT('B', B), POINT('G', p(W, 0, deck)), POINT('J', p(0, D, shoulder))], show: ['side'], parts: ['base'], cam: VIEW_CAM.side,
    what: 'מעבירים את גבולות העומק ל־Π₃. בונים את הגבהים של המדרגה הנמוכה והדופן הגבוהה בכל עומק שבו הן נמשכות.',
    why: 'במבט מצד שמאל הדופן הנמוכה מסתירה חלק מהדופן שמעברה. קו ראש המדרגה נשאר נראה במקום שבו הוא פונה אלינו.',
    source: 'גובה הרצפה ושני מפלסי הבסיס מ־Π₂. העומק המלא מהמסגרת של Π₁.',
    next: 'בודקים איפה הראש העליון מתחיל ונגמר בעומק.', mistake: 'להעתיק את רוחב המדרגה לחזית הצד, שבה ציר הרוחב נבלע.',
    quiz: question('איזו מידה נותנת את רוחב המסגרת ב־Π₃?', 'מלוא העומק מתוך Π₁', 'מלוא הרוחב ב־Π₂', 'הגובה ב־Π₂', 'מבט הצד משמר עומק וגובה.'),
  }),
  stage('head-profile', 'מעבירים את הראש והשיפוע', {
    points: [POINT('P', P), POINT('S', p(xLip, dCap1, zBevel)), POINT('T', p(xLip, dCap0, zLip))], show: ['side'], parts: ['cap'], cam: VIEW_CAM.side,
    what: 'מעבירים כל קצה של הראש לפי אותו זוג נתונים. למשל P₃ נמצא בגובה קצה האלכסון בחזית ובעומק השפה הקדמית של הראש במבט העל.',
    why: 'השיפוע בחזית משנה רוחב וגובה. בהיטל צד הרוחב נבלע, ושני קצות השיפוע באותה תחנת עומק נופלים על אותו אנך.',
    source: 'Π₂ נותן את גובה תחילת השיפוע, הקצה העליון ותחתית הבליטה. Π₁ נותן את שתי שפות העומק של הראש.',
    next: 'מעבירים את שפת הכיס ואת מפלס הרצפה שלו.', mistake: 'להעתיק את האלכסון של Π₂ כאילו הוא אמור להיות אלכסון גם ב־Π₃.',
    quiz: question('למה קצות השיפוע יכולים ליפול על אותו אנך ב־Π₃?', 'יש להם עומק משותף', 'יש להם גובה משותף', 'יש להם רוחב זהה', 'האופק של Π₃ הוא עומק.'),
  }),
  stage('pocket-profile', 'הכיס העליון והנראות שלו', {
    points: [POINT('Q', Q), POINT('R', p(xShelf, dPocket1, shelf))], show: ['side'], parts: ['pocket'],
    what: 'מעבירים את שתי שפות המלבן הפנימי מ־Π₁ ואת הגובה של המפלס המקווקו מ־Π₂ ומסמנים את Q₃ ו־R₃.',
    why: 'שפת החלל מגיעה רק לעומקים של המלבן הפנימי. קטע ב־Π₃ גלוי אם אין חומר לפניו לאורך מבט הצד.',
    source: 'המלבן הקטן במבט העל והקו האופקי המקווקו בראש החזית.',
    next: 'בודקים מה מסתתר בתחתית ובשיפוע השמאלי.', mistake: 'להניח שקו מקווקו בחזית חייב להישאר מקווקו גם בצד.',
    quiz: question('איפה קוראים את גובה רצפת הכיס?', 'בקו המקווקו העליון ב־Π₂', 'במלבן הפנימי ב־Π₁', 'בפתח התחתון', 'המלבן ב־Π₁ קובע עומק, והמקווקו ב־Π₂ קובע גובה.'),
  }),
  stage('base-cuts', 'התעלה התחתונה והשיפוע השמאלי', {
    points: [POINT('F', F), POINT('U', p(slot.left, 0, slot.roof)), POINT('M', Ramp)], show: ['side'], parts: ['slot', 'ramp'],
    what: 'מעבירים את גג תעלת זנב־היונה ואת שתי תחנות העומק של השיפוע השמאלי. עוברים קרן־קרן מצד שמאל ומבדילים בין קו גלוי לנסתר.',
    why: 'השיפוע המקומי נחתך רק באזור המרכזי בעומק. התעלה התחתונה נמשכת לעומק הגוף ומוסתרת מהצד על ידי החומר שלידה.',
    source: 'צורת הטרפז בבסיס בחזית וקוויו המקווקווים בעל. קטעי הרוחב הקצרים משמאל במבט העל נותנים את גבולות השיפוע.',
    next: 'מנקים את קווי ההעברה ובודקים את שלושת המבטים יחד.', mistake: 'לשרטט את תעלת זנב־היונה לאורך כל הרוחב של החזית או לסגור אותה כחור מלבני.',
    quiz: question('ממה יודעים שהתעלה נמשכת גם מאחור?', 'מקווים מקווקווים העוברים לאורך העומק ב־Π₁', 'מהחץ K₂', 'מהגובה המלא', 'המקווקווים ב־Π₁ עוקבים אחר שפות התעלה לכל העומק.'),
  }),
  stage('finish', 'שלושת ההיטלים הנקיים', {
    show: ['side'], parts: ['base', 'cap', 'pocket', 'slot', 'ramp'], ref: SOURCES.visibility,
    what: 'משאירים רציף את הנראה ומקווקו את מה שמוסתר. משווים את הקצוות במודל לשלושת המבטים.',
    why: 'לחיתוך בין קווי עזר מותר לקבוע מיקום, אבל חיבור סופי דורש קצה אמיתי בגוף.',
    source: 'השרטוט המשולב והמודל הנצפה בניצב מצד שמאל.',
    next: 'עוברים לאיזומטריה. משתמשים באותם הפרשי רוחב, עומק וגובה.',
    mistake: 'להשאיר את קו 45° בשרטוט הסופי במקום בשכבת קווי העזר.',
    quiz: question('מתי מחברים שתי נקודות בקו סופי?', 'כאשר יש במודל קצה המחבר ביניהן', 'בכל פעם ששני קווי עזר נחתכים', 'כאשר הן באותו גובה', 'קווי העזר קובעים את המקום בלבד.'),
  }),
];

export const STEPS = [
  axesStep('K₂ מגיע משמאל ומלמעלה בחזית, ו־K₁ משמאל ומלפנים במבט העל. מסמנים דרך A את מערכת הצירים הימנית.'),
  isoStage('base', 'מסגרת הבסיס ושני הגבהים', {
    edges: edges('base'), transfers: [
      T('top', A, p(W, 0, 0), A, p(W, 0, 0), 'רוחב הבסיס'),
      T('top', A, p(0, D, 0), A, p(0, D, 0), 'עומק הבסיס'),
      T('front', A, p(0, 0, shoulder), A, p(0, 0, shoulder), 'גובה המדרגה'),
      T('front', p(W, 0, 0), p(W, 0, deck), p(W, 0, 0), p(W, 0, deck), 'גובה הדופן הגבוהה'),
    ], what: 'סוגרים מעטפת בסיס במקבילים ל־x ול־y, ומעמידים את הגובה המתאים בכל מיקום.',
    why: 'המסגרת והגבהים קובעים את נקודות המוצא של החיתוכים ושל הראש.',
    source: 'רוחב ועומק מ־Π₁. גובה המדרגה ומפלס הדופן הימנית מ־Π₂.',
    next: 'בונים את התעלה מתחת לבסיס ואת השיפוע שמשמאל.', mistake: 'למדוד גובה מקו x₁₂ במקום מתחתית הגוף.',
  }),
  isoStage('cuts', 'החיתוכים בבסיס', {
    edges: edges('slot', 'ramp'), transfers: [
      T('front', p(0, 0, 0), p(slot.mouthLeft, 0, 0), A, p(slot.mouthLeft, 0, 0), 'שפת התעלה ברצפה'),
      T('front', p(0, 0, 0), p(0, 0, slot.roof), p(slot.left, 0, 0), p(slot.left, 0, slot.roof), 'גובה גג התעלה'),
      T('top', p(xRamp, 0, 0), p(xRamp, dRamp0, 0), p(xRamp, 0, shoulder), Ramp, 'תחילת השיפוע בעומק'),
    ], what: 'ממקמים את ארבע פינות הטרפז בחזית משני רוחבים בכל גובה ומעבירים כל פינה לאחור במקביל ל־y. לשיפוע השמאלי מסמנים את שני העומקים ורק אז מחברים את קצותיו.',
    why: 'הטרפז נמשך ללא שינוי לאורך העומק. השיפוע השמאלי מוגבל בין שני עומקים פנימיים.',
    source: 'Π₂ נותן את הטרפז ואת גובה השיפוע. Π₁ נותן את גבולות העומק שלו.',
    next: 'בונים את הבליטה העליונה מעל מפלס הבסיס.', mistake: 'להעתיק את שיפוע דופן הטרפז במד זווית במקום לחבר את פינותיו.',
  }),
  isoStage('cap', 'הראש, הבליטה והאלכסון', {
    edges: edges('cap'), transfers: [
      T('top', p(xCrown, 0, 0), p(xCrown, dCap0, 0), p(xCrown, 0, 0), p(xCrown, dCap0, 0), 'עומק הפינה P'),
      T('front', p(xCrown, 0, 0), p(xCrown, 0, H), p(xCrown, dCap0, 0), P, 'גובה הפינה P'),
    ], what: 'ממקמים את תחתית הבליטה והקצה המשופע לפי הרוחב והגובה בחזית, ומעמידים אותם בעומקי המסגרת העליונה. מחברים את קצות השיפוע.',
    why: 'פינה כמו P צריכה שלושה נתונים. סדר העבודה הוא רוחב, עומק ואז גובה, כדי שהגובה יעלה מהמקום הנכון בבסיס.',
    source: 'שבירת הקו ב־Π₂ קובעת רוחב וגובה. גבול המלבן החיצוני ב־Π₁ קובע עומק.',
    next: 'ממקמים את רצפת הכיס ואת השפות שלה בתוך הראש.', mistake: 'להעלות את הגובה מהמישור הקדמי כשנקודת P יושבת עמוק יותר.',
  }),
  isoStage('pocket', 'רצפת הכיס העליון', {
    edges: edges('pocket'), transfers: [
      T('top', p(xEnd, dCap0, 0), p(xEnd, dPocket0, 0), p(xEnd, dCap0, shelf), Q, 'כניסה לעומק הכיס'),
      T('front', p(xEnd, 0, 0), p(xEnd, 0, shelf), p(xEnd, dPocket0, 0), Q, 'גובה רצפת הכיס'),
    ], what: 'מסמנים את שני עומקי הכיס לאורך y. מעמידים את גובה הרצפה ומחברים אל המפגש של הרצפה עם השיפוע.',
    why: 'הרצפה אופקית, ולכן כל נקודותיה יושבות באותו גובה. השיפוע קובע את המקום שבו הרצפה נעצרת.',
    source: 'עומקי הכיס מהמלבן הפנימי ב־Π₁. גובה הרצפה מהקו המקווקו ב־Π₂.',
    next: 'עוברים למבט K ומנקים את קווי העזר.', mistake: 'למדוד את הכניסה מכיוון לא עקבי או להעמיד את הרצפה בגובה העליון של הראש.',
  }),
  cleanIso(),
];
