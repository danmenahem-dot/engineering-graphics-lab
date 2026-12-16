import * as original from 'bracket-model';
import { solidFromFaces } from '../../core/solid-faces.mjs?v=0cfa527637';
import { SOURCES, POINT, stage, question } from '../lesson-data.mjs?v=0cfa527637';
import { bracketWalkthrough } from './bracket-walkthrough.mjs?v=0cfa527637';

const { W, D, H, base, leftTower, shoulder, chamferLeft } = original;
const scale = 11;
const p = (x, d, h) => [x * scale, d * scale, h * scale];
const fromOriginal = ([x, y, z]) => p(x, D - y, z);
export const solid = solidFromFaces({ W: W * scale, D: D * scale, H: H * scale },
  original.faces.map(({ points, kind }) => ({ v: points.map(fromOriginal), part: kind })));
export const PART_NAMES = { base: 'בסיס קטום', wall: 'דופן', rib: 'צלע חיזוק' };

const A = p(0, 0, 0), P = fromOriginal(original.P), Q = fromOriginal(original.Q);
const B = p(chamferLeft, 0, base), C = p(0, D - shoulder, base), U = p(leftTower, D, H);
const lesson = bracketWalkthrough(solid, [POINT('A', A), POINT('B', B), POINT('C', C), POINT('P', P), POINT('Q', Q), POINT('U', U)], base * scale);
export const PROJECTIONS = [
  stage('choose', 'למה מתחילים דווקא במבט הצד', {
    points: [POINT('P', P), POINT('Q', Q)], path: 'view',
    what: 'מסובבים למבט משמאל. מחפשים מבט שבו הקצה P–Q של צלע החיזוק מופיע כאלכסון עם שני קצותיו.',
    why: 'הצלע משנה עומק וגובה, והרוחב של P ושל Q זהה. במבט הצד שני המשתנים שלה גלויים.',
    source: 'נתונה האיזומטריה בלבד. בחרנו כחזית את הצד שממנו רואים את פני הדופן ואת צלע החיזוק. A היא פינת המסגרת החיצונית.',
    next: 'בונים את P₃ ו־Q₃ לפני שסוגרים את צורת הצד.', mistake: 'לבחור חזית או צד לפי הזווית של קו בצילום האיזומטרי.',
    ref: '[מרצה] הרצאה 5, שקופית 13 · בחירת מבט החזית',
    quiz: question('איזה מבט שומר את שני המשתנים של P–Q?', 'הצד Π₃, עומק וגובה', 'העל Π₁, עומק ורוחב', 'החזית Π₂, רוחב וגובה', 'זוג נקודות זה משתנה בעומק ובגובה. ב־Π₃ רואים את שניהם.'),
  }),
  ...lesson.projections,
  stage('finish', 'שלושה היטלים נקיים', {
    ref: SOURCES.visibility,
    what: 'עוברים על הפריסה המלאה ומסירים את קווי הבנייה. משווים כל קצה במודל לייצוג שלו בשלושת המבטים.',
    why: 'ההיטל שומר רק שני רכיבים. אם לקצה יש שינוי גובה ועומק בלבד, כל מבט מראה צירוף אחר מהם.',
    source: 'מבט צד, חזית ועל שנבנו מן האיזומטריה הנתונה.',
    next: 'בלשונית איזומטריה אפשר לבנות בחזרה את הגוף מאותן מידות יחסיות.',
    mistake: 'לקרוא למרחקים היחסיים מידות ממשיות במ״מ. בתמונה אין מידות.',
    quiz: question('איזה מבט מציג את שתי הקטימות במלוא צורתן?', 'Π₁, מבט העל', 'Π₂, החזית', 'Π₃, הצד', 'לקטימות בבסיס יש רכיבי רוחב ועומק.'),
  }),
];

export const STEPS = lesson.iso;
export const isoVisibility = lesson.isoVisibility;
