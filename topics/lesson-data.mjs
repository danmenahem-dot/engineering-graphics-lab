export const SOURCES = {
  views: '[מרצה] הרצאה 1, שקופיות 9–11 · היטלי נקודה',
  miter: '[מרצה] הרצאה 3, שקופית 4 · קו עזר 45° בשרטוט פרוס',
  visibility: '[מרצה] הרצאה 5, שקופית 9 · סוגי קווים',
  iso: '[מרצה] הרצאה 5, שקופיות 10, 16 · איזומטריה ומערכות צירים',
};
export const ISO_CAM = { az: -45, el: 35.26 };
export const VIEW_CAM = { front: { az: 0, el: 0 }, top: { az: 0, el: 89.9 }, side: { az: -90, el: 0 } };
export const POINT = (name, p) => ({ name, p });
export const T = (view, a, b, c, d, label) => ({ view, from: [a, b], to: [c, d], label });

export function question(q, correct, wrong, moreWrong, explanation) {
  return { q, options: [[wrong, false, 'איזו קואורדינטה קו העזר צריך לשמור?'],
    [correct, true, explanation], [moreWrong, false, 'עקוב אחרי אותה פינה במודל ובמבטים.']] };
}

export function stage(id, title, { what, why, source, next, mistake, ref = SOURCES.miter, quiz,
  points = [], show = [], parts = [], cam = ISO_CAM, path, hints = [source, why] }) {
  return { id, title, what, why, source, next, mistake, ref, quiz, hints, cam, transfers: [], edges: [],
    projection: { points, show, parts, path } };
}

export function isoStage(id, title, { what, why, source, next, mistake, transfers = [], edges = [], quiz, cam = ISO_CAM }) {
  return { id, title, what, why, source, next, mistake, transfers, edges, quiz, cam,
    ref: SOURCES.iso, hints: [source, why] };
}

export function axesStep(example) {
  return isoStage('axes', 'מציבים את הצירים דרך A', {
    what: 'מתחילים ב־z אנכי. מ־A מציירים את כיווני הבנייה ‎−x ב־30°, ‎−y ב־150° ו־‎+z ב־90°, במדידה מהאופק ימינה.',
    why: 'הצירים קובעים את הכיוון שבו מעתיקים רוחב, עומק וגובה. בין שלושת הכיוונים החיוביים יש 120°.',
    source: example, next: 'סוגרים מסגרת לבסיס לפני שממקמים את השיפועים.',
    mistake: 'להעתיק את זווית האלכסון שבחזית. זוויות הצירים קבועות, ואת הקו הנטוי בונים משני קצותיו.',
    quiz: question('איזה כיוון מסמן גובה מעל A?', '‎+z, אנכית', '‎−y', '‎−x', 'רק z משנה את הגובה.'),
  });
}

export function cleanIso() {
  return isoStage('check', 'שרטוט איזומטרי נקי', {
    what: 'משאירים את קצות הגוף שנראים מכיוון ההסתכלות ומנקים את קווי העזר.',
    why: 'הקווים הצבעוניים שימשו למיקום נקודות. קו רציף סופי מייצג קצה של הגוף שנראה לעין.',
    source: 'משווים את התוצאה למודל לפי K ולכל שלושת ההיטלים.',
    next: 'בחר קצה במודל ובדוק באילו מבטים הוא נראה כקו ובאילו הוא מתקצר לנקודה.',
    mistake: 'להשאיר קו שעובר דרך פאה קדמית, או להדגיש קו ציר כאילו הוא קצה.',
    quiz: question('מה מדגישים בשרטוט האיזומטרי הסופי?', 'את קצות הגוף הגלויים לפי K',
      'כל קו עזר', 'כל קו נסתר', 'הסיבוב במודל מדגים איזו פאה חוסמת את קו הראייה.'),
  });
}
