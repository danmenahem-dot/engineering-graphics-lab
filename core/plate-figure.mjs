import { projector } from './geometry.mjs?v=0cfa527637';
import { toTrueSize } from '../topics/lecture7-sections.mjs?v=0cfa527637';

// Plate change (החלפת לוחות) for a section plane that is perpendicular to Π₂: a new plate Π₄ parallel to A–A.
// Every length in the 2D stages is drawn at one scale K, so transfers on screen are real transfers.
const K = 88, X0 = 190, Z0 = 330, TOP_Y = 590, DEPTH_GAP = 4.4, f = 5;
const L = (a, b, c) => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" class="${c}"/>`;
const T = (p, text, extra = '') => `<text x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" class="hw6t" ${extra}>${text}</text>`;
const dot = (p, label, c) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="${c}"/>${label ? T([p[0] + 7, p[1] - 6], label) : ''}`;
const ease = t => t * t * (3 - 2 * t);

export function plateGeometry(entry) {
  const cut = entry.cut;
  const pts = entry.rings.flatMap((r, ri) => r.map((p, i) => {
    const [u, v] = toTrueSize(cut, p).map(n => n / 24);
    return { n: ri * 4 + i + 1, X: (p[0] - 25) / 24, Y: (p[1] - 25) / 24, Z: p[2] / 24, u, v, p, ring: ri };
  }));
  const tn = Math.hypot(cut.u[0], cut.u[2]), ux = cut.u[0] / tn, uz = cut.u[2] / tn;
  const zc = cut.origin[2] / 24, T0 = [X0, Z0 - zc * K], tdir = [ux, -uz], nrm = [uz, ux];
  const along = u => [T0[0] + tdir[0] * u * K, T0[1] + tdir[1] * u * K];
  const off = (u, v) => { const a = along(u); return [a[0] + nrm[0] * (DEPTH_GAP + v) * K, a[1] + nrm[1] * (DEPTH_GAP + v) * K]; };
  const stations = [...new Map(pts.map(q => [q.u.toFixed(3), q])).values()].sort((a, b) => a.u - b.u);
  return { pts, stations, along, off, tdir, nrm, fp: (X, Z) => [X0 + X * K, Z0 - Z * K], tp: (X, Y) => [X0 + X * K, TOP_Y + Y * K] };
}

function base2D(entry, g, opts = {}) {
  const { fp, tp, along } = g, pk = .32, ph = 1.35;
  let o = `<g>${L(fp(-1, 0), fp(1, 0), 'hw6l')}${L(fp(-1, 0), fp(0, 2.4), 'hw6l')}${L(fp(1, 0), fp(0, 2.4), 'hw6l')}` +
    [[-pk, 0, -pk, ph], [pk, 0, pk, ph], [-pk, ph, pk, ph]].map(([a, b, c, d]) => L(fp(a, b), fp(c, d), 'hw6l hw6d')).join('') + '</g>';
  o += T([X0 - 40, Z0 - 235], 'חזית Π₂') + T([X0 - 40, 478], 'על Π₁');
  o += [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, 1], [-1, 1, 1, -1]].map(([a, b, c, d]) => L(tp(a, b), tp(c, d), 'hw6l')).join('') +
    [[-pk, -pk, pk, -pk], [pk, -pk, pk, pk], [pk, pk, -pk, pk], [-pk, pk, -pk, -pk]].map(([a, b, c, d]) => L(tp(a, b), tp(c, d), 'hw6l hw6d')).join('');
  const t1 = along(-1.35), t2 = along(1.35);
  o += L(t1, t2, 'hw6trace') + T([t2[0] + 6, t2[1]], 'A–A', 'style="fill:#ff7ab6"');
  if (opts.points !== false) {
    for (const q of g.stations) o += dot(fp(q.X, q.Z), g.pts.filter(r => Math.abs(r.u - q.u) < 1e-3).map(r => r.n + '₂').join('='), '#ffcd5a');
    for (const q of g.pts) o += dot(tp(q.X, q.Y), q.n + '₁', '#7fb2f5');
  }
  return o;
}

function iso3D(entry, shift) {
  const P = projector(entry.solid).iso('left'), cut = entry.cut;
  const n = cut.n, off = 2.6 * 24 * shift;
  const shifted = r => r.map(p => p.map((c, i) => c + n[i] * off));
  const all = entry.solid.edges.flatMap(e => [P(e.a), P(e.b)]).concat(entry.rings.flatMap(r => shifted(r).map(P)));
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(760 / (x1 - x0), 520 / (y1 - y0));
  const m = p => { const [u, v] = P(p); return [70 + (u - x0) * k, 640 - (v - y0) * k]; };
  return { m, shifted };
}

function threeD(entry, stage) {
  const { m, shifted } = iso3D(entry, 1);
  const poly = (r, fill, stroke, dash = '') => `<path d="M ${r.map(p => m(p).map(n => n.toFixed(1)).join(' ')).join(' L ')} Z" fill="${fill}" stroke="${stroke}" stroke-width="2.2" ${dash}/>`;
  let o = entry.solid.edges.map(e => L(m(e.a), m(e.b), 'hw6l')).join('');
  o += `<path d="${entry.rings.map(r => 'M ' + r.map(p => m(p).map(n => n.toFixed(1)).join(' ')).join(' L ') + ' Z').join(' ')}" fill="url(#hw6Hatch)" fill-rule="evenodd" stroke="#ffcd5a" stroke-width="2.4"/>`;
  const plate = entry.rings.map(shifted);
  o += entry.rings[0].map((p, i) => L(m(p), m(plate[0][i]), 'hw6proj')).join('');
  o += plate.map((r, i) => poly(r, i ? 'rgba(10,15,30,.9)' : 'rgba(127,178,245,.22)', '#7fb2f5')).join('');
  o += T([870, 40], 'הלוח החדש Π₄ (כחול) מקביל למישור החתך (צהוב)', 'style="font-size:17px" text-anchor="end"');
  if (stage >= 3) o += T([870, 66], 'הקווים המקווקווים: קרני ההטלה על Π₄, ניצבות ללוח ולחתך, ולכן החתך מופיע בו בגודלו האמיתי.', 'style="font-size:14px" text-anchor="end"');
  return o;
}

export function plateFigure(entry, stage, t = 1) {
  const g = plateGeometry(entry), { pts, stations, along, off, fp, tp } = g;
  const P = pts[0];
  let o = `<defs><marker id="ah" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#ffcd5a"/></marker></defs>`;
  if (stage === 2 || stage === 3) o += threeD(entry, stage);
  else if (stage === 4) {
    const { m, shifted } = iso3D(entry, 1), plate = entry.rings.map(shifted), e = ease(t);
    const pos = (q, ri, i) => { const a = m(plate[ri][i]), b = off(q.u, q.v); return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]; };
    o += `<g opacity="${(e).toFixed(2)}">${base2D(entry, g, { points: false })}</g>`;
    const path = ri => { const rp = pts.filter(q => q.ring === ri); return rp.length ? 'M ' + rp.map((q, i) => pos(q, ri, i).map(n => n.toFixed(1)).join(' ')).join(' L ') + ' Z' : ''; };
    o += `<path d="${path(0)} ${path(1)}" fill="url(#hw6Hatch)" fill-rule="evenodd" stroke="#7fb2f5" stroke-width="2.4"/>`;
    const a = off(-1.3, 0), b = off(1.1, 0);
    o += `<g opacity="${e.toFixed(2)}">${L(a, b, 'hw6axis')}</g>`;
    o += T([870, 40], 'הלוח Π₄ מסתובב סביב ציר העזר עד שהוא על דף השרטוט (הנפשה סכמטית)', 'style="font-size:16px" text-anchor="end"');
  } else {
    o += base2D(entry, g, { points: stage !== 5 || true });
    if (stage === 1) {
      const loop = r => !r.length ? '' : 'M ' + r.map(q => tp(q.X, q.Y).map(n => n.toFixed(1)).join(' ')).join(' L ') + ' Z';
      o += `<path d="${loop(pts.slice(0, 4))} ${loop(pts.slice(4))}" fill="none" stroke="#ff9d5c" stroke-width="2" stroke-dasharray="6 4"/>`;
      o += L(along(stations[0].u), along(stations.at(-1).u), 'hw6trace');
      o += T([360, 520], 'בעל: צורה מעוותת (לא החתך האמיתי)', 'style="fill:#ff9d5c"') + T([360, 235], 'בחזית: קטע בלבד', 'style="fill:#ff9d5c"');
    }
    if (stage >= 5) { const a = off(-1.3, 0), b = off(1.1, 0); o += L(a, b, 'hw6axis') + T([a[0] - 20, a[1] + 22], 'ציר עזר ∥ A–A') ; }
    if (stage >= 6) for (const q of stations) o += L(along(q.u), off(q.u, 1.35), 'hw6proj');
    if (stage >= 7) o += L(tp(-1.15, 0), tp(1.15, 0), 'hw6axis') + T([tp(1.15, 0)[0] + 6, tp(1.15, 0)[1] + 4], 'קו ייחוס y = 0');
    if (stage >= 8) o += L(tp(P.X, 0), tp(P.X, P.Y), 'hw6depth') + T([tp(P.X, P.Y / 2)[0] - 58, tp(P.X, P.Y / 2)[1]], `y = ${(Math.abs(P.Y) * f).toFixed(1)}`, 'style="fill:#6fcf97"');
    const twin = pts.find(q => q !== P && Math.abs(q.u - P.u) < 1e-6 && Math.abs(q.v + P.v) < 1e-6);
    if (stage === 9) {
      // one compass opening, copied to BOTH sides of the reference line of the plate (the points of a pair are symmetric)
      const piv = off(P.u, 0), r = Math.abs(P.v) * K;
      for (const dir of [1, -1]) {
        const hinge = [piv[0] + g.nrm[0] * dir * r * .5 + g.tdir[0] * r * .9, piv[1] + g.nrm[1] * dir * r * .5 + g.tdir[1] * r * .9], pen = off(P.u, Math.abs(P.v) * dir);
        const a1 = Math.atan2(g.nrm[1] * dir, g.nrm[0] * dir), arc = d => [piv[0] + Math.cos(a1 + d) * r, piv[1] + Math.sin(a1 + d) * r];
        o += L(piv, hinge, 'hw6depth') + L(pen, hinge, 'hw6depth') +
          `<path d="M ${arc(-.3).map(n => n.toFixed(1)).join(' ')} A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 ${dir > 0 ? 1 : 0} ${arc(.3).map(n => n.toFixed(1)).join(' ')}" fill="none" stroke="#6fcf97" stroke-width="2"/>`;
        if (dir === 1) o += T([hinge[0] + 8, hinge[1]], 'פתיחת המחוגה = y');
      }
      o += dot(piv, 'ננעץ בציר', '#6fcf97') + T([piv[0] + 10, piv[1] + 18], 'אותו y לשני הצדדים');
    }
    if (stage === 10) o += dot(off(P.u, 0), '', '#6fcf97') + L(off(P.u, -Math.abs(P.v)), off(P.u, Math.abs(P.v)), 'hw6depth') +
      dot(off(P.u, P.v), String(P.n), '#6fcf97') + (twin ? dot(off(twin.u, twin.v), String(twin.n), '#6fcf97') : '');
    if (stage >= 11) for (const q of pts) o += L(off(q.u, 0), off(q.u, q.v), 'hw6depth') + dot(off(q.u, q.v), String(q.n), '#6fcf97');
    if (stage >= 12) {
      const path = r => !r.length ? '' : 'M ' + r.map(q => off(q.u, q.v).map(n => n.toFixed(1)).join(' ')).join(' L ') + ' Z';
      o += `<path d="${path(pts.slice(0, 4))} ${path(pts.slice(4))}" fill="${stage >= 13 ? 'url(#hw6Hatch)' : 'none'}" fill-rule="evenodd" stroke="#fff" stroke-width="2.4"/>`;
    }
  }
  return `<svg class="hw6-ts" viewBox="0 0 900 720" role="img" aria-label="החלפת לוחות, שלב ${stage + 1}"><defs><pattern id="hw6Hatch" patternUnits="userSpaceOnUse" width="9" height="9" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="9" stroke="#e8edf3" stroke-width="1.1"/></pattern></defs>${o}</svg>`;
}

const S = (title, chapter, what, why, q, a, b, c, teach) => ({ chapter, title, what, why, law: 'true-size', q, options: [a, b, c], type: 'plate', teach });
export function plateSteps() {
  return [
    S('זיהוי הצורך בגודל אמיתי', '5 · הבנת החלפת לוחות',
      'בקשת המטלה: את חתך A–A בגודלו האמיתי. בחזית A–A הוא קו נטוי, ובעל הוא צורה שנראית כמו מרובע.',
      'צורה נראית בגודל אמיתי רק במבט שניצב אליה. כאן שני המבטים נתונים באלכסון ביחס למישור החתך.',
      'מתי אפשר למדוד צורה ישירות בהיטל?', 'כשהמישור שלה מקביל ללוח ההטלה', 'כשהיא נראית סגורה', 'כשהיא בחזית',
      { see: 'חזית ועל, ועקבה נטויה.', sign: 'העקבה אינה אופקית ואינה אנכית, כלומר המישור אינו מקביל לאף לוח.', unknown: 'איך נראית הצורה כשמסתכלים עליה ישר.', law: 'צורה וגודל אמיתיים בהיטל על לוח מקביל.', why: 'כל נקודה במישור באותו מרחק מהלוח, ולכן שום כיוון בצורה לא מתקצר.', draw: 'עדיין כלום. מזהים רק שצריך לוח חדש.', check: 'האם העקבה מקבילה לציר x₁₂ או ניצבת לו? אם לא, מישור נטוי.', similar: 'כל חתך או פאה שנראים כקו נטוי בחזית דורשים מבט עזר.' }),
    S('למה ההיטלים הנתונים מעוותים', '5 · הבנת החלפת לוחות',
      'בעל החתך מופיע כמצולע (כתום): הרוחב נשמר, אך המרחק לאורך A–A מתקצר. בחזית הוא קטע אחד בלבד.',
      'כל קטע בחתך שמשתנה גם בגובה נראה בעל באורך קצר מהאמיתי. בחזית נראה רק האורך לאורך העקבה, בלי העומק.',
      'מה חסר בחזית כדי לשחזר את הצורה האמיתית?', 'העומק y של כל נקודה', 'הגובה z של כל נקודה', 'הרוחב x של כל נקודה',
      { see: 'מצולע כתום בעל וקטע בחזית.', sign: 'שני ההיטלים אינם דומים לצורה שמעוניינים בה.', unknown: 'אורכם האמיתי של צלעות החתך.', law: 'קיצור: אורך ההיטל = אורך אמיתי × cos α.', why: 'הצלעות נוטות ללוח בזווית α.', draw: 'כלום.', check: 'השוו את רוחב המצולע בעל לרוחב הצורה האמיתית בהמשך.', similar: 'תמיד כשמבקשים ״בגודל אמיתי״ של משהו נטוי.' }),
    S('הלוח החדש Π₄ במרחב', '5 · הבנת החלפת לוחות',
      'מניחים לוח הטלה חדש Π₄ לא על אחד משלושת הלוחות, אלא בכיוון המישור החותך (כחול באיור).',
      'כך המבט החדש ניצב לחתך. הלוח החדש ניצב ל־Π₂, כי המישור החותך ניצב ל־Π₂, ולכן הוא עדיין ״מכיר״ את הגובה והרוחב מהחזית.',
      'לאיזה לוח ניצב Π₄ כאן?', 'ל־Π₂', 'ל־Π₁', 'ל־Π₃',
      { see: 'הלוח הכחול מקביל לפרוסה הצהובה.', sign: 'A–A נראה כקו בחזית, ולכן המישור ניצב ל־Π₂.', unknown: 'איפה Π₄ יושב בדף.', law: 'החלפת לוחות: לוח חדש ניצב ללוח אחד שנשאר.', why: 'רק כך אפשר להעביר מידות בין המבט החדש לבין המבט שנשאר.', draw: 'עדיין כלום, רק מדמיינים את הלוח.', check: 'האם הלוח החדש ניצב ל־Π₂?', similar: 'בכל חתך שמישורו ניצב ללוח.' }),
    S('למה Π₄ מקביל למישור החיתוך', '5 · הבנת החלפת לוחות',
      'קרני ההטלה על Π₄ ניצבות לו, ולכן הן ניצבות גם למישור החתך (המקביל לו). כל נקודת חתך נמצאת באותו מרחק מ־Π₄.',
      'במרחק קבוע אין קיצור. כל מרחק בתוך החתך מועתק כמות שהוא.',
      'למה החתך מופיע ב־Π₄ בגודל אמיתי?', 'כי הוא מקביל ללוח', 'כי הוא גדול מספיק', 'כי הוא בצבע אחר',
      { see: 'קווים מקווקווים ניצבים לשני המישורים.', sign: 'שתי הצורות באיור זהות.', unknown: 'איך עוברים מזה לדף שטוח.', law: 'משטח המקביל ללוח הטלה מופיע בו בגודלו ובצורתו.', why: 'ההטלה הניצבת בין שני מישורים מקבילים היא העתקה.', draw: 'כלום.', check: 'מדדו באיור שהקווים המקווקווים שווים באורכם.', similar: 'כל פאה נטויה: לוח עזר מקביל לה.' }),
    S('סיבוב ופריסת הלוח', '5 · הבנת החלפת לוחות',
      'מסובבים את Π₄ סביב הציר המשותף עם Π₂ עד שהוא על דף השרטוט. לחצו על ״נגן שוב״ כדי לראות את התנועה.',
      'הציר שסביבו מסובבים נשאר במקומו, והמרחקים מהציר נשמרים. לכן אפשר לבנות את הלוח ישר על הדף.',
      'מה נשמר כשהלוח מסתובב?', 'המרחק של כל נקודה מציר הסיבוב', 'הכיוון של כל קו', 'המיקום בדף',
      { see: 'מצולע מתקרב מהמרחב אל הדף.', sign: 'הציר נשאר במקומו.', unknown: 'איפה בדיוק על הדף כל נקודה.', law: 'סיבוב לוח שומר מרחקים מהציר.', why: 'הסיבוב אינו מעוות.', draw: 'מכאן ואילך מציירים על הדף בקנה מידה אחד.', check: 'ההנפשה סכמטית. המרחקים נמדדים בשלבים הבאים.', similar: 'כל פריסת לוחות.' }),
    S('בונים ציר עזר מקביל לעקבה A–A', '6 · בניית הגודל האמיתי',
      'מרחיקים מהעקבה קו דק מקביל לה: ציר העזר. הוא מייצג את הפגישה בין Π₂ ל־Π₄ ונמצא במרחק כלשהו מהחזית.',
      'כל מידה אחרי כן נמדדת ממנו. הוא מקביל לעקבה כי Π₄ מקביל לחתך.',
      'ביחס למה מקביל ציר העזר?', 'לעקבה A–A', 'לציר x₁₂', 'לצלע הבסיס',
      { see: 'קו מקווקו־נקודה, מקביל ל־A–A.', sign: 'העקבה קובעת את כיוון הציר.', unknown: 'איפה על הציר כל נקודה.', law: 'ציר בין שני לוחות הוא קו הצטלבותם.', why: 'ציר מקביל לעקבה שומר את כיוון המרחקים לאורכה.', draw: 'ציר עזר דק מקביל ל־A–A, מחוץ לגוף.', check: 'מדדו שהמרחק בין הציר לעקבה קבוע לכל אורכם.', similar: 'בכל חתך נטוי ל־Π₂.' }),
    S('מעבירים ניצב מכל נקודת חיתוך אל ציר העזר', '6 · בניית הגודל האמיתי',
      'מכל תחנה על העקבה מעבירים קו דק ניצב לעקבה, אל מעבר לציר העזר. יש ארבע תחנות, ולכל אחת מהן נקודות עם אותו מיקום לאורך A–A.',
      'המיקום לאורך A–A נשמר כי הציר מקביל לעקבה. המרחק לאורכה הוא רכיב אחד של המרחק האמיתי, והרכיב השני (העומק) יתווסף בשלב הבא.',
      'מה קובע הקו הניצב?', 'את המיקום לאורך A–A', 'את העומק', 'את הגובה',
      { see: 'ארבעה קווים כחולים מקווקווים.', sign: 'שתי נקודות על אותה תחנה נמצאות על אותו קו ניצב.', unknown: 'כמה רחוק לאורך כל קו.', law: 'קו הטלה ניצב ללוח החדש.', why: 'כיוון ההטלה על Π₄ ניצב לעקבה.', draw: 'ארבעה קווים ניצבים לעקבה.', check: 'הקווים מקבילים זה לזה.', similar: 'כל מבט עזר.' }),
    S('מסמנים קו ייחוס במבט העל', '6 · בניית הגודל האמיתי',
      'במבט העל מסמנים קו ייחוס: הקו האמצעי של הפירמידה (y = 0), שממנו נמדד העומק.',
      'הציר שבחזית ציר העזר מייצג את אותו מישור סימטריה, ולכן אותו קו ייחוס חייב לשמש לכל הנקודות.',
      'מדוע חייבים להשתמש באותו קו ייחוס לכל הנקודות?', 'כדי שכל העומקים יימדדו מאותו מקום', 'כדי לחסוך בדיו', 'כי הוא מתחת לחזית',
      { see: 'קו אופקי בעל דרך מרכז הריבוע.', sign: 'הגוף סימטרי סביב הקו.', unknown: 'העומק של כל נקודה מהקו הזה.', law: 'מרחק נמדד מקו ייחוס קבוע.', why: 'אחרת הצורה תתעוות.', draw: 'קו דק אופקי בעל.', check: 'האם הוא עובר דרך מרכז הריבוע?', similar: 'כשהגוף אינו סימטרי: בוחרים קצה כקו ייחוס.' }),
    S('מודדים את העומק של נקודה אחת', '6 · בניית הגודל האמיתי',
      'לוקחים את נקודה 1. במבט העל מודדים מקו הייחוס עד 1₁. הערך מופיע באיור, בקנה מידה שבו צלע הבסיס שווה ל־10.',
      'העומק y נקרא רק מהעל, כי רק שם הוא נראה בגודל אמיתי.',
      'מאיזה מבט נקרא העומק?', 'מהעל', 'מהחזית', 'מהאיזומטריה',
      { see: 'קטע ירוק בעל בין קו הייחוס ל־1₁.', sign: 'הקטע ניצב לקו הייחוס.', unknown: 'איך להעביר אותו לציור החדש.', law: 'העתקת מרחק בעזרת מחוגה.', why: 'מחוגה שומרת מרחק מדויק.', draw: 'כלום, רק מודדים במחוגה.', check: 'מדדו שוב: אותו ערך?', similar: 'כל נקודה בלוח עזר.' }),
    S('מעבירים את המרחק במחוגה', '6 · בניית הגודל האמיתי',
      'פותחים את המחוגה בגודל y. נועצים בנקודת המפגש של הקו הניצב עם ציר העזר, ומסמנים קשת על הקו הניצב משני צידי הציר: אותו מרחק y, פעם לכל כיוון, כי שתי נקודות הזוג סימטריות סביב קו האמצע.',
      'המחוגה מעתיקה מרחק בלי מדידה מחדש ובלי להיות תלויה בזווית.',
      'איפה נועצים את המחוגה?', 'בנקודת המפגש של הניצב עם ציר העזר', 'בנקודה 1₂', 'בפינת הדף',
      { see: 'קשת ירוקה על הקו הניצב.', sign: 'פתיחת המחוגה שווה לקטע y בעל.', unknown: 'איפה על הניצב הקשת חותכת.', law: 'מעגל הוא אוסף נקודות במרחק קבוע.', why: 'הנקודה בלוח נמצאת במרחק y מהציר.', draw: 'קשת קצרה על הניצב, משני צידי הציר אם הנקודה הסימטרית.', check: 'הקשת חותכת את הניצב בנקודה אחת בכל צד.', similar: 'כל העתקת מרחק.' }),
    S('מסמנים את הנקודה בלוח העזר', '6 · בניית הגודל האמיתי',
      'נקודה 1 מסומנת בחיתוך הקשת עם הקו הניצב.',
      'הנקודה מקיימת שני תנאים: על הניצב (מיקום לאורך A–A) ובמרחק y מהציר.',
      'מה קובע את מיקומה של 1 בלוח?', 'חיתוך הניצב עם הקשת', 'חיתוך הניצב עם העקבה', 'הגובה בחזית',
      { see: 'נקודה ירוקה.', sign: 'חיתוך הניצב והקשת.', unknown: 'שאר הנקודות.', law: 'חיתוך שני תנאים קובע נקודה.', why: 'כל תנאי מגביל ממד אחד.', draw: 'נקודה קטנה ואות.', check: 'המרחק מהציר שווה ל־y.', similar: 'כל סימון נקודה.' }),
    S('חוזרים לכל הנקודות', '6 · בניית הגודל האמיתי',
      'חוזרים על מדידה, מחוגה וסימון לכל שמונה הנקודות. בכל ניצב יש שתי נקודות משני צידי הציר (+y ו־−y) כי בחזית שתיהן מתלכדות.',
      'ארבע תחנות בחזית הן שמונה נקודות במרחב. העומק מההיטל השני מפריד ביניהן.',
      'כמה נקודות יתקבלו על כל ניצב?', 'שתיים, משני צידי הציר', 'אחת', 'ארבע',
      { see: 'שמונה נקודות ירוקות.', sign: 'סימטריה סביב הציר.', unknown: 'איך מחברים.', law: 'התאמה בין נקודות בשלושה מבטים.', why: 'כל נקודה מקבלת מיקום לאורך ועומק.', draw: 'שבע נקודות נוספות.', check: 'ספרו נקודות: שמונה.', similar: 'כל חתך עם חלל.' }),
    S('מחברים לפי פאות משותפות', '6 · בניית הגודל האמיתי',
      'מחברים את ארבע נקודות המעטפת (1–2–3–4) לטרפז, ואת ארבע נקודות הכיס (5–6–7–8) למלבן. מחברים רק נקודות שנמצאות על אותה פאה.',
      'מישור חותך כל פאה לאורך ישר, לכן שתי נקודות על אותה פאה מחוברות בקטע ישר. נקודות על פאות שונות אינן מחוברות ישירות.',
      'אילו נקודות מותר לחבר?', 'שתיים על אותה פאה', 'כל שתיים סמוכות בדף', 'כל שתיים באותו ניצב',
      { see: 'טרפז ומלבן.', sign: 'שתי לולאות סגורות.', unknown: 'מה לקווקו.', law: 'חיתוך מישור עם פאה הוא ישר.', why: 'פאה מישורית.', draw: 'שני מצולעים בקו עבה.', check: 'בכל מצולע ארבע צלעות.', similar: 'כל חתך של פירמידה.' }),
    S('מקווקוים את החומר ומשאירים את החלל ריק', '7 · בדיקה סופית',
      'מקווקוים רק בין הטרפז למלבן. המלבן הפנימי הוא חלל הכיס ולכן נשאר ריק.',
      'פסי חתך מסמנים חומר שהמישור פגש. מקום שהמישור עבר בו בחלל אינו מקווקו.',
      'איפה לא מקווקוים?', 'בתוך חלל הכיס', 'בתוך המעטפת', 'בשום מקום',
      { see: 'שטח בין שתי לולאות.', sign: 'שתי לולאות: חיצונית לחומר ופנימית לחלל.', unknown: 'האם הצורה נכונה.', law: 'קווקוו חתך מסמן חומר.', why: 'ריק אין בו חומר.', draw: 'פסים ב־45° בין הלולאות.', check: 'הפנימי נמצא בתוך החיצוני. סימטריה. אורך הצלעות מול החזית.', similar: 'כל חתך חלול.' }),
  ];
}
