// ליבה גאומטרית טהורה (בלי DOM) — משמשת את המעבדה, את הסרטון ואת הבדיקות.
// קואורדינטות גוף: u = רוחב (ימינה בחזית), d = עומק מהשפה הקדמית לאחור, h = גובה.
export const C30 = Math.cos(Math.PI / 6);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const norm = v => mul(v, 1 / Math.hypot(...v));
export const lerp = (a, b, t) => a.map((n, i) => n + (b[i] - n) * t);
export const dist = (a, b) => Math.hypot(...a.map((n, i) => n - b[i]));

function newell(v) {
  const n = [0, 0, 0];
  v.forEach((p, i) => { const q = v[(i + 1) % v.length]; n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]); });
  return norm(n);
}

export function makeSolid({ W, D, H, faces, edges }) {
  return { W, D, H, faces: faces.map(f => ({ ...f, n: newell(f.v) })), edges };
}

// כיוון אל הצופה (בקואורדינטות גוף) לכל מבט
export const VIEW_EYE = { front: [0, -1, 0], top: [0, 0, 1], side: [-1, 0, 0] };
// side: 'left' | 'right' — מאיזה צד מסתכלים לפי K (תמיד מלפנים ומלמעלה, כמו בשקופית 16)
export const kEye = side => norm([side === 'left' ? -1 : 1, -1, 1]);

export function projector(solid) {
  const { W, D } = solid;
  return {
    front: ([u, , h]) => [u, h],
    top: ([u, d]) => [u, -(D - d)],              // זווית ראשונה: האחור צמוד ל־x₁₂, החזית למטה
    side: ([, d, h]) => [D - d, h],
    // שרטוט איזומטרי באורך אמיתי לאורך הצירים (הרצאה 5, שקופית 10). הראשית: הפינה התחתונה הקרובה לעין
    iso: side => side === 'left'
      ? ([u, d, h]) => [(u - d) * C30, h + (u + d) / 2]
      : ([u, d, h]) => [(u - W + d) * C30, h + (W - u + d) / 2],
  };
}

// מערכת הצירים של המרצה (הרצאה 5, שקופית 16): מבט משמאל → מערכת ימנית (x+ שמאלה); מימין → שמאלית (x+ ימינה). y+ תמיד קדימה.
export function axisSystem(solid, side) {
  const origin = side === 'left' ? [0, 0, 0] : [solid.W, 0, 0];
  const x = side === 'left' ? [-1, 0, 0] : [1, 0, 0];
  return { side, name: side === 'left' ? 'מערכת ימנית' : 'מערכת שמאלית', origin, x, y: [0, -1, 0], z: [0, 0, 1] };
}
export function courseCoords(solid, side, p) {
  const s = axisSystem(solid, side), q = sub(p, s.origin);
  return [dot(q, s.x), dot(q, s.y), dot(q, s.z)].map(n => (Math.abs(n) < 1e-9 ? 0 : n));
}
// שם הציר עם סימן עבור תנועה מ־a ל־b (מקבילה לציר). null אם הקטע נטוי.
export function signedAxis(solid, side, a, b) {
  const d = sub(courseCoords(solid, side, b), courseCoords(solid, side, a));
  const nz = d.map((n, i) => [Math.abs(n) > 1e-6, i]).filter(x => x[0]);
  if (nz.length !== 1) return null;
  const i = nz[0][1]; return (d[i] > 0 ? '+' : '−') + 'xyz'[i];
}

function segDist2(p, a, b, i, j) {
  const dx = b[i] - a[i], dy = b[j] - a[j], l = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p[i] - a[i]) * dx + (p[j] - a[j]) * dy) / l));
  return (a[i] + t * dx - p[i]) ** 2 + (a[j] + t * dy - p[j]) ** 2;
}
function inside(face, p, coverSeams) {
  const ax = face.n.map(Math.abs), k = ax.indexOf(Math.max(...ax)), [i, j] = [0, 1, 2].filter(q => q !== k), v = face.v;
  let c = false;
  for (let a = 0, b = v.length - 1; a < v.length; b = a++) {
    const ya = v[a][j], yb = v[b][j];
    if ((ya > p[j]) !== (yb > p[j]) && p[i] < (v[b][i] - v[a][i]) * (p[j] - ya) / (yb - ya) + v[a][i]) c = !c;
  }
  if (!c && !coverSeams) return false;
  for (let a = 0, b = v.length - 1; a < v.length; b = a++) {
    if (segDist2(p, v[b], v[a], i, j) < (coverSeams ? 1e-12 : 1e-4)) return !!coverSeams;
  }
  return c;
}
export function isHidden(solid, p, eye) {
  for (const f of solid.faces) {
    const den = dot(f.n, eye); if (Math.abs(den) < 1e-9) continue;
    const t = dot(f.n, sub(f.v[0], p)) / den; if (t <= 1e-3) continue;
    if (inside(f, add(p, mul(eye, t)), solid.coverFaceSeams)) return true;
  }
  return false;
}
// The first face an observer sees along the orthographic ray toward p.
export function firstBlocker(solid, p, eye) {
  let first = null;
  for (const [index, face] of solid.faces.entries()) {
    const den = dot(face.n, eye);
    if (Math.abs(den) < 1e-9) continue;
    const distance = dot(face.n, sub(face.v[0], p)) / den;
    if (distance <= 1e-3 || distance <= (first?.distance ?? 0)) continue;
    const point = add(p, mul(eye, distance));
    if (inside(face, point, solid.coverFaceSeams)) first = { index, point, distance };
  }
  return first;
}
// חלוקת קצה לקטעים גלויים/נסתרים עבור כיוון צופה
export function runs(solid, edge, eye, n = 48) {
  const out = []; let cur = null;
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, vis = !isHidden(solid, lerp(edge.a, edge.b, (t0 + t1) / 2), eye);
    if (cur && cur.vis === vis) cur.t1 = t1; else { cur = { t0, t1, vis }; out.push(cur); }
  }
  return out.map(r => ({ id: edge.id, a: lerp(edge.a, edge.b, r.t0), b: lerp(edge.a, edge.b, r.t1), vis: r.vis }));
}
// קווי מבט דו־ממדיים. קו שמתקצר לנקודה אינו מוחזר. סדר: נסתרים תחילה, כדי שהגלוי יצויר מעל
export function viewLines(solid, project, eye) {
  const out = [];
  for (const e of solid.edges) for (const r of runs(solid, e, eye)) {
    const a = project(r.a), b = project(r.b);
    if (dist(a, b) > 1e-6) out.push({ id: r.id, a, b, vis: r.vis });
  }
  return out.sort((x, y) => x.vis - y.vis);
}
export function edgeInfo(solid, edge, side = 'left') {
  const P = projector(solid), d = sub(edge.b, edge.a);
  const moving = d.map((n, i) => [Math.abs(n) > 1e-6, i]).filter(x => x[0]).map(x => x[1]);
  const axis = moving.length === 1 ? ['x', 'y', 'z'][moving[0]] : null;
  const len = f => dist(f(edge.a), f(edge.b));
  return { axis, trueLength: dist(edge.a, edge.b), front: len(P.front), top: len(P.top), side: len(P.side), iso: len(P.iso(side)) };
}
