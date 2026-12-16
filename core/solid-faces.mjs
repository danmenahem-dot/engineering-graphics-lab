import { dist, dot, makeSolid, norm, sub } from './geometry.mjs?v=0cfa527637';

const EPS = 1e-7;
const key = p => p.map(x => Math.round(x / EPS)).join(',');
const planeNormal = ([a, b, c]) => {
  const [x, y, z] = sub(b, a), [u, v, w] = sub(c, a);
  return norm([y * w - z * v, z * u - x * w, x * v - y * u]);
};

// Split shared boundaries at T-junctions, then discard edges between coplanar faces.
export function solidFromFaces(dim, rawFaces, partAt) {
  const faces = rawFaces.map(({ v, part }) => ({
    v: v.filter((p, i) => dist(p, v[(i + v.length - 1) % v.length]) > EPS), part,
  })).filter(f => f.v.length >= 3);
  const vertices = [...new Map(faces.flatMap(f => f.v.map(p => [key(p), p]))).values()];
  const boundaries = new Map();
  for (const face of faces) {
    const n = planeNormal(face.v);
    for (const [i, a] of face.v.entries()) {
      const b = face.v[(i + 1) % face.v.length], d = sub(b, a), len2 = dot(d, d);
      const stops = vertices.map(p => ({ p, t: dot(sub(p, a), d) / len2 }))
        .filter(({ p, t }) => t >= -EPS && t <= 1 + EPS && dist(p, a.map((x, k) => x + d[k] * t)) < EPS)
        .sort((x, y) => x.t - y.t);
      for (let j = 1; j < stops.length; j++) {
        const p = stops[j - 1].p, q = stops[j].p;
        if (dist(p, q) < EPS) continue;
        const id = [key(p), key(q)].sort().join('|');
        if (!boundaries.has(id)) boundaries.set(id, { a: p, b: q, normals: [], part: face.part });
        boundaries.get(id).normals.push(n);
      }
    }
  }
  const segments = [...boundaries.values()].filter(({ normals: [n, ...others] }) =>
    !others.length || others.some(other => Math.abs(dot(n, other)) < 1 - EPS));
  for (const e of segments) e.part = partAt?.(e) ?? e.part;
  // A subdivision inside a straight edge is invisible. Preserve genuine vertices at branches.
  for (const p of vertices) {
    const incident = segments.filter(e => key(e.a) === key(p) || key(e.b) === key(p));
    if (incident.length !== 2 || incident[0].part !== incident[1].part) continue;
    const ends = incident.map(e => key(e.a) === key(p) ? e.b : e.a);
    if (dot(norm(sub(ends[0], p)), norm(sub(ends[1], p))) > -1 + EPS) continue;
    incident[0].a = ends[0]; incident[0].b = ends[1];
    segments.splice(segments.indexOf(incident[1]), 1);
  }
  const solid = makeSolid({ ...dim, faces, edges: segments.map(({ a, b, part }, i) => ({ id: `e${i + 1}`, a, b, part })) });
  solid.coverFaceSeams = true;
  return solid;
}

// Vertical intervals in each rectangular cell. Interval boundaries are affine in x.
// The faces along cell boundaries are exactly the material that is exposed there.
export function cellFaces(us, ds, section) {
  const cells = us.slice(1).map((u, i) => ds.slice(1).map((d, j) =>
    section((us[i] + u) / 2, (ds[j] + d) / 2)));
  const faces = [];
  const push = (v, part) => faces.push({ v, part });

  function wall(intervals, neighbor, lo, hi, xy) {
    const bounds = [...intervals, ...neighbor].flatMap(({ bottom, top }) => [bottom, top]);
    const cuts = [lo, hi];
    for (const [i, f] of bounds.entries()) for (const g of bounds.slice(i + 1)) {
      const a = f(lo) - g(lo), b = f(hi) - g(hi);
      if (a * b < -EPS) cuts.push(lo + (hi - lo) * a / (a - b));
    }
    cuts.sort((a, b) => a - b);
    for (let k = 1; k < cuts.length; k++) {
      const a = cuts[k - 1], b = cuts[k], m = (a + b) / 2;
      if (b - a <= EPS) continue;
      const levels = bounds.slice().sort((f, g) => f(m) - g(m));
      for (let n = 1; n < levels.length; n++) {
        const bottom = levels[n - 1], top = levels[n];
        if (top(m) - bottom(m) <= EPS) continue;
        const z = (bottom(m) + top(m)) / 2;
        const inside = r => r.bottom(m) < z && z < r.top(m);
        const exposed = intervals.find(inside);
        if (exposed && !neighbor.some(inside)) push([xy(a, bottom(a)), xy(b, bottom(b)), xy(b, top(b)), xy(a, top(a))], exposed.part);
      }
    }
  }

  for (const [i, column] of cells.entries()) for (const [j, intervals] of column.entries()) {
    const x0 = us[i], x1 = us[i + 1], d0 = ds[j], d1 = ds[j + 1];
    for (const { bottom, top, part } of intervals) for (const z of [bottom, top]) {
      push([[x0, d0, z(x0)], [x1, d0, z(x1)], [x1, d1, z(x1)], [x0, d1, z(x0)]], part);
    }
    for (const [x, other] of [[x0, i - 1], [x1, i + 1]]) {
      const at = rs => rs.map(({ bottom, top, part }) => ({ bottom: () => bottom(x), top: () => top(x), part }));
      wall(at(intervals), at(cells[other]?.[j] ?? []), d0, d1, (d, z) => [x, d, z]);
    }
    for (const [d, other] of [[d0, j - 1], [d1, j + 1]]) {
      wall(intervals, column[other] ?? [], x0, x1, (x, z) => [x, d, z]);
    }
  }
  return faces;
}
