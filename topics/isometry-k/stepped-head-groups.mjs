// מאחד את 61 פעולות הראש לצעדי לימוד: פעולה שחוזרת בשפה האחורית, או קצוות שסוגרים אותו חלק, מוצגים יחד.
// הפעולות הבודדות נשארות זמינות (HEAD_ACTIONS) לבדיקות.

const G = (id, members, title, text) => ({ id, members, title, ...text });
export const HEAD_GROUPS = [
  G('cap', ['cap'], 'מזהים איפה הראש יושב', {
    why: 'הראש יושב על הדופן הגבוהה. משמאל יש לו בליטה שתלויה באוויר מעל המדרגה הנמוכה, ובראשו חתוך כיס. בונים מלמטה למעלה: המגע, תחתית הבליטה, השיפוע, ובסוף הכיס.',
    next: 'מתחילים ב־B, הפינה הקדמית־שמאלית שבה הראש פוגש את הדופן הגבוהה.',
  }),
  G('head-b-x', ['head-b-x', 'head-b-y', 'head-b-z'], 'B · פינת המגע הקדמית־שמאלית', {
    what: 'שלוש מידות מ־A, כל אחת לאורך ציר אחד: הרוחב עד המדרגה (‎−x), העומק עד השפה הקדמית של הראש (‎−y), וגובה הדופן הגבוהה (‎+z).',
    why: 'נקודה במרחב צריכה רוחב, עומק וגובה. באיזומטריה מעתיקים כל מידה רק לאורך הציר שלה, ולכן מגיעים ל־B בשלוש תנועות.',
    source: 'Π₂: הרוחב עד אנך המדרגה, והגובה של הקו האופקי הגבוה. Π₁: העומק עד השפה הקדמית של המלבן החיצוני.',
    next: 'שאר פינות המגע נבדלות מ־B בציר אחד בלבד, ולכן כל אחת מהן היא מידה אחת.',
  }),
  G('head-c', ['head-c', 'head-d', 'head-e', 'head-edge-e49', 'head-edge-e62', 'head-edge-e54'], 'C, D, E · המלבן שעליו הראש יושב', {
    what: 'מ־B ממשיכים סביב המלבן: C ברוחב (‎−x), D בעומק (‎−y), ו־E חזרה ברוחב (‎+x). מחברים B–C, C–D, D–E.',
    why: 'כל פינה נבדלת מהקודמת בציר אחד בלבד. זה מלבן אופקי בגובה הדופן הגבוהה.',
    source: 'Π₁: הרוחב והעומק של המלבן החיצוני. הגובה לא משתנה.',
    next: 'הצלע הרביעית, B–E, לא משורטטת. בשלב הבא בודקים למה.',
  }),
  G('head-open-contact', ['head-open-contact'], null, {}),
  G('head-b-prime', ['head-b-prime', 'head-e-prime'], 'B′ ו־E′ · עולים לתחתית הבליטה', {
    what: 'מ־B עולים ב־‎+z עד גובה תחתית הבליטה, ומסמנים B′. אותה מידה בדיוק מ־E נותנת את E′.',
    why: 'הבליטה מתחילה בגובה הקו האופקי שמתחת לשיפוע ב־Π₂. הגובה הזה זהה בשפה הקדמית ובשפה האחורית, לכן מעתיקים פעמיים את אותה מידה.',
    source: 'Π₂: מהקו האופקי הגבוה עד הקו האופקי שמתחת לשיפוע.',
    next: 'מ־B′ ומ־E′ יוצאים שמאלה, אל קצה הבליטה.',
  }),
  G('head-f-prime', ['head-f-prime', 'head-g-prime'], 'F′ ו־G′ · קצה הבליטה', {
    what: 'מ־B′ נוסעים ב־‎+x (שמאלה) באורך הבליטה ומסמנים F′. אותו אורך מ־E′ נותן את G′.',
    why: 'הבליטה תלויה מעל המדרגה הנמוכה. התחתית שלה אופקית, ולכן רק הרוחב משתנה.',
    source: 'Π₂: אורך הקו האופקי שמתחת לשיפוע, מאנך המדרגה עד הקצה השמאלי.',
    next: 'יש ארבע פינות לתחתית הבליטה. סוגרים אותה.',
  }),
  G('head-edge-e19', ['head-edge-e19', 'head-edge-e20', 'head-edge-e25', 'head-edge-e47', 'head-edge-e52', 'head-edge-e53'], 'סוגרים את תחתית הבליטה', {
    what: 'מחברים B′–F′, F′–G′, G′–E′ ו־E′–B′, ואת שני האנכים B–B′ ו־E–E′.',
    why: 'זה מלבן אופקי שתלוי באוויר. האנכים הם הפינות של הדופן שעליה הוא נשען.',
    source: 'הנקודות שכבר סומנו. אין מידה חדשה.',
    next: 'מ־F′ ומ־G′ עולים לראש הדופן השמאלית הקצרה.',
  }),
  G('head-l', ['head-l', 'head-l-prime'], 'L ו־L′ · ראש הדופן השמאלית הקצרה', {
    what: 'מ־F′ עולים ב־‎+z עד הגובה שבו השיפוע מתחיל, ומסמנים L. אותה מידה מ־G′ נותנת את L′.',
    why: 'ב־Π₂ זה הקטע האנכי הקצר משמאל, מתחת לאלכסון. שם הדופן האנכית מתחלפת בשיפוע.',
    source: 'Π₂: הקטע האנכי הקצר בקצה השמאלי של הבליטה.',
    next: 'מ־L בונים את P, הקצה העליון של השיפוע.',
  }),
  G('head-p-z', ['head-p-x', 'head-p-z', 'head-p-prime-x', 'head-p-prime-z'], 'P ו־P′ · הקצה העליון של השיפוע', {
    what: 'מ־L נוסעים ב־‎−x עד הרוחב של P, ועולים ב־‎+z עד הגובה המלא. אותן שתי מידות מ־L′ נותנות את P′.',
    why: 'האלכסון אינו מקביל לאף ציר, ולכן לא מעתיקים אותו. בונים את הקצה שלו בשתי מידות לאורך צירים, ורק אז מחברים.',
    source: 'Π₂: ההפרש ברוחב ובגובה בין תחילת האלכסון לסופו.',
    next: 'מ־P ומ־P′ ממשיכים בגובה המלא ימינה, אל הקצה הימני של הראש.',
  }),
  G('head-u', ['head-u', 'head-u-prime'], 'U ו־U′ · הפינות הימניות העליונות', {
    what: 'מ־P נוסעים ב־‎−x עד הקצה הימני של הראש, ומסמנים U. אותה מידה מ־P′ נותנת את U′.',
    why: 'נשארים בגובה המלא, ומשתנה רק הרוחב.',
    source: 'Π₂: אורך הקו העליון של הראש.',
    next: 'כל פינות המתאר של הראש קיימות. משרטטים את הקצוות.',
  }),
  G('head-edge-e23', ['head-edge-e23', 'head-edge-e27', 'head-edge-e22', 'head-edge-e21', 'head-edge-e26'], 'משרטטים את הדופן הקצרה ואת השיפוע', {
    what: 'מחברים F′–L ו־G′–L′ (הדופן הקצרה), L–L′ (הקפל בין הדופן לשיפוע), ו־L–P, L′–P′ (שני קצוות השיפוע).',
    why: 'כאן האלכסון נוצר: מחברים שתי נקודות שנבנו לפי צירים.',
    source: 'הנקודות שכבר סומנו.',
    next: 'משרטטים את הראש העליון ואת הדופן הימנית.',
  }),
  G('head-edge-e42', ['head-edge-e42', 'head-edge-e45', 'head-edge-e63', 'head-edge-e68'], 'משרטטים את הראש העליון והדופן הימנית', {
    what: 'P–U ו־P′–U′ בגובה המלא. C–U ו־D–U′ עולים אנכית מהדופן הגבוהה.',
    why: 'אלה הקצוות החיצוניים של הראש. כאן המתאר שלו נסגר.',
    source: 'הנקודות שכבר סומנו.',
    next: 'המתאר סגור. עכשיו חותכים בו את הכיס.',
  }),
  G('head-t', ['head-t', 'head-t-prime'], 'T ו־T′ · שפות הכיס על קו השיפוע', {
    what: 'על הקו P–P′ מסמנים לאורך ‎−y את שני עומקי הכיס: T ואחריה T′.',
    why: 'הכיס הוא פס באמצע העומק, והשפות שלו נקראות במלבן הפנימי ב־Π₁.',
    source: 'Π₁: שתי השפות הארוכות של המלבן הפנימי.',
    next: 'מעבירים את אותן שתי שפות לקצה הימני.',
  }),
  G('head-v', ['head-v', 'head-v-prime'], 'V ו־V′ · אותן שפות בקצה הימני', {
    what: 'מ־T ומ־T′ נוסעים ב־‎−x עד הקו U–U′, ומסמנים V ו־V′.',
    why: 'שפות הכיס מקבילות ל־x לכל אורך הראש.',
    source: 'אותו רוחב כמו P–U.',
    next: 'יורדים מהקצה הימני לרצפת הכיס.',
  }),
  G('head-q', ['head-q', 'head-q-prime'], 'Q ו־Q′ · יורדים לרצפת הכיס', {
    what: 'מ־V ומ־V′ יורדים ב־‎−z בהפרש שבין הגובה המלא לקו המקווקו ב־Π₂.',
    why: 'הקו המקווקו העליון ב־Π₂ הוא רצפת הכיס, שמוסתרת מלפנים. הוא מקור הגובה שלה.',
    source: 'Π₂: מהקו העליון עד הקו המקווקו.',
    next: 'הולכים על הרצפה שמאלה, עד שהיא פוגשת את השיפוע.',
  }),
  G('head-s', ['head-s', 'head-s-prime'], 'S ו־S′ · הרצפה פוגשת את השיפוע', {
    what: 'מ־Q ומ־Q′ נוסעים ב־‎+x לאורך הרצפה, עד המקום שבו הקו המקווקו פוגש את האלכסון ב־Π₂.',
    why: 'הרצפה אופקית והשיפוע נטוי. את נקודת המפגש קוראים ב־Π₂, ולא מנחשים אותה.',
    source: 'Π₂: נקודת החיתוך של הקו המקווקו עם האלכסון.',
    next: 'יש את כל פינות הכיס. משרטטים את השפות שלו.',
  }),
  G('head-edge-e36', ['head-edge-e36', 'head-edge-e37', 'head-edge-e61', 'head-edge-e66', 'head-edge-e43', 'head-edge-e44'], 'משרטטים את פתח הכיס בראש', {
    what: 'P–T ו־T′–P′, ‏U–V ו־V′–U′: הקצוות של הראש נקטעים בפתח. T–V ו־T′–V′ הן שפות הפתח.',
    why: 'במקום שבו חתוך הכיס אין חומר, ולכן הקצוות החיצוניים נעצרים בשפות הכיס.',
    source: 'הנקודות שכבר סומנו.',
    next: 'משרטטים את דפנות הכיס ואת הרצפה שלו.',
  }),
  G('head-edge-e64', ['head-edge-e64', 'head-edge-e67', 'head-edge-e28', 'head-edge-e31', 'head-edge-e29', 'head-edge-e30', 'head-edge-e24'], 'משרטטים את דפנות הכיס ואת הרצפה', {
    what: 'V–Q ו־V′–Q′ יורדים בדופן הימנית. S–T ו־S′–T′ הם החתך של הכיס בשיפוע. S–Q ו־S′–Q′ הן שפות הרצפה, ו־S–S′ הוא המפגש של הרצפה עם השיפוע.',
    why: 'כל קו כאן הוא מפגש של שתי פאות: דופן הכיס, הרצפה או השיפוע.',
    source: 'הנקודות שכבר סומנו.',
    next: 'נשאר קצה אחד, Q–Q′, שנראה רק בחלקו. מוצאים איפה הוא חוזר להיראות.',
  }),
  G('head-visibility-break', ['head-visibility-break'], null, {}),
  G('head-edge-e65', ['head-edge-e65'], null, {}),
];

const uniq = list => [...new Map(list.filter(Boolean).map(x => [x.name ?? JSON.stringify(x), x])).values()];

export function mergeHead(actions) {
  const byId = new Map(actions.map(s => [s.id, s]));
  const used = HEAD_GROUPS.flatMap(g => g.members);
  const missing = actions.filter(s => !used.includes(s.id)).map(s => s.id);
  if (missing.length || used.length !== actions.length) throw Error(`Head groups do not cover the actions: ${missing.join(', ')}`);
  return HEAD_GROUPS.map(g => {
    const members = g.members.map(id => byId.get(id)), first = members[0];
    if (members.length === 1) {
      return { ...first, ...(g.title ? { title: g.title } : {}), ...Object.fromEntries(['what', 'why', 'source', 'next', 'mistake'].filter(k => g[k]).map(k => [k, g[k]])) };
    }
    const edgeActs = members.filter(m => m.detail.edge), edges = members.flatMap(m => m.edges);
    const kinds = edgeActs.map(m => `${m.title.replace('קצה ', '')}: ${m.detail.kind}`).join(' · ');
    const quizFrom = edgeActs.find(m => m.detail.kind !== 'גלוי כולו') ?? edgeActs[0];
    const d = {
      chapter: first.detail.chapter,
      actions: members.map(m => ({ start: m.detail.start, target: m.detail.target, along: m.detail.along, kind: m.detail.kind, transfer: m.transfers.length > 0 })),
      start: first.detail.start, target: members.at(-1).detail.target,
      edges: edgeActs.map(m => m.detail.edge), focus: edges.length ? edges : undefined,
      leading: members.flatMap(m => m.detail.leading ?? []).filter(t => !members.some(x => x.transfers.includes(t))),
      witnesses: members.flatMap(m => m.detail.witnesses ?? []), references: members.flatMap(m => m.detail.references ?? []),
    };
    return {
      ...first, id: g.id, title: g.title,
      transfers: members.flatMap(m => m.transfers), edges,
      what: g.what, why: kinds ? `${g.why} נראות לפי K: ${kinds}.` : g.why, source: g.source, next: g.next, mistake: first.mistake,
      quiz: edges.length && !members.some(m => m.transfers.length) ? quizFrom.quiz : first.quiz,
      hints: [g.source, g.why], drawCaption: edges.length ? g.title : first.drawCaption,
      detail: d, points: uniq(members.flatMap(m => [m.detail.start, m.detail.target])),
    };
  });
}
