import { add, dist, dot, lerp, makeSolid, mul, norm, sub } from '../core/geometry.mjs?v=0cfa527637';
import { solidFromFaces } from '../core/solid-faces.mjs?v=0cfa527637';

export const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
const EPS = 1e-6;
const pointKey = p => p.map(v => Math.round(v / 1e-4)).join(',');
const polygon = (v, part = 'base') => ({ v, part });
const sides = a => a.map((p, i) => [p, a[(i + 1) % a.length]]);

function bounds(faces) {
  const vertices = faces.flatMap(f => f.v);
  const span = [0, 1, 2].map(i => Math.max(...vertices.map(p => p[i])) - Math.min(...vertices.map(p => p[i])));
  return { W: span[0], D: span[1], H: span[2] };
}

export function pyramid(homework) {
  const h = homework ? 2.4 : 2.2, offset = 25, k = 24;
  const p = ([x, y, z]) => [offset + x * k, offset + y * k, z * k];
  const base = (homework ? [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    : [[-1, 0], [0, -1], [1, 0], [0, 1]]).map(([x, y]) => p([x, y, 0]));
  const apex = p([0, 0, h]), faces = sides(base).map(([a, b]) => polygon([a, b, apex], 'slope'));
  if (homework) {
    const ring = base.map(([x, y]) => [(x - offset) * .32 + offset, (y - offset) * .32 + offset, 0]);
    const ceiling = ring.map(([x, y]) => [x, y, 1.35 * k]);
    sides(ring).forEach(([a, b], i) => {
      const j = (i + 1) % 4;
      faces.push(polygon([base[i], base[j], b, a]), polygon([a, b, ceiling[j], ceiling[i]], 'notch'));
    });
    faces.push(polygon(ceiling, 'notch'));
  } else faces.push(polygon(base));
  const solid = solidFromFaces({ W: 2 * offset, D: 2 * offset, H: h * k }, faces);
  const rise = homework ? 1.19 : -.80, z = k * (homework ? .74 : 1.10);
  const cut = plane([-rise, 0, 1], [offset, offset, z]);
  // u follows the sloping trace in Π₂. v coincides with the true depth axis.
  cut.u = norm([1, 0, rise]);
  cut.v = [0, 1, 0];
  return { solid, cut };
}

export function plane(normal, origin) {
  const n = norm(normal);
  const u = norm(cross(Math.abs(n[2]) > .95 ? [0, 1, 0] : [0, 0, 1], n));
  return { n, origin, u, v: cross(n, u) };
}
export const toTrueSize = (cut, p) => [dot(sub(p, cut.origin), cut.u), dot(sub(p, cut.origin), cut.v)];
export const signed = (cut, p) => dot(cut.n, sub(p, cut.origin));
export const sectionArea = (cut, ring) => sides(ring.map(p => toTrueSize(cut, p)))
  .reduce((area, [[a, b], [c, d]]) => area + a * d - b * c, 0) / 2;

function hit(a, b, cut) {
  const u = signed(cut, a), v = signed(cut, b);
  if ((u < -EPS && v > EPS) || (u > EPS && v < -EPS)) return lerp(a, b, u / (u - v));
  if (Math.abs(u) < EPS) return a;
  return null;
}

function cleanLoop(points) {
  return points.filter((p, i) => {
    const a = points[(i + points.length - 1) % points.length], b = points[(i + 1) % points.length];
    return Math.hypot(...cross(sub(p, a), sub(b, p))) > EPS;
  });
}

// Each planar face contributes one boundary chord. Chords assemble into loops.
// Coplanar whole faces are avoided in the teaching sliders by an infinitesimal offset.
export function sectionRings(solid, cut) {
  const coords = new Map(), links = new Map(), used = new Set();
  for (const face of solid.faces) {
    const points = [...new Map(sides(face.v).flatMap(([a, b]) => {
      const p = hit(a, b, cut); return p ? [[pointKey(p), p]] : [];
    })).entries()];
    if (points.length !== 2) continue;
    const [[ka, a], [kb, b]] = points;
    if (dist(a, b) < EPS) continue;
    const e = [ka, kb].sort().join('|');
    if (used.has(e)) continue;
    used.add(e);
    const append = (k, j) => links.set(k, [...links.get(k) ?? [], j]);
    coords.set(ka, a); coords.set(kb, b);
    append(ka, kb); append(kb, ka);
  }
  const rings = [], pending = new Set(used);
  const edgeId = (a, b) => [a, b].sort().join('|');
  while (pending.size) {
    const [start, next] = pending.values().next().value.split('|'), keys = [start];
    pending.delete(edgeId(start, next));
    let cursor = next;
    while (cursor !== start) {
      keys.push(cursor);
      const onward = links.get(cursor).find(q => pending.has(edgeId(cursor, q)));
      if (!onward) break;
      pending.delete(edgeId(cursor, onward)); cursor = onward;
    }
    if (cursor === start && keys.length >= 3) {
      const ring = cleanLoop(keys.map(k => coords.get(k)));
      if (ring.length >= 3 && Math.abs(sectionArea(cut, ring)) > EPS) rings.push(ring);
    }
  }
  return rings.sort((a, b) => Math.abs(sectionArea(cut, b)) - Math.abs(sectionArea(cut, a)));
}

// Teaching examples without dimensions. The tube and elbow have real through-bores.
const offset = [38, 31, 32];
function tube(stations) {
  const count = 24, faces = [], edges = [];
  const ring = (station, inside) => {
    const { p, n, r, bore } = station, u = [0, 1, 0], v = cross(n, u), radius = inside ? bore : r;
    return Array.from({ length: count }, (_, i) => {
      const a = 2 * Math.PI * i / count;
      return add(add(p, offset), add(mul(u, radius * Math.cos(a)), mul(v, radius * Math.sin(a))));
    });
  };
  const outer = stations.map(s => ring(s, false)), inner = stations.map(s => ring(s, true));
  const band = (a, b, part) => sides(a).forEach(([p, q], i) => faces.push(polygon([p, q, b[(i + 1) % count], b[i]], part)));
  const rim = (a, part) => sides(a).forEach(([a, b]) => edges.push({ id: `rim-${edges.length}`, a, b, part }));
  for (let j = 1; j < stations.length; j++) {
    band(outer[j - 1], outer[j], 'base');
    if (dist(stations[j - 1].p, stations[j].p) > EPS) band(inner[j - 1], inner[j], 'notch');
  }
  for (const j of [0, stations.length - 1]) {
    band(outer[j], inner[j], 'rib'); rim(inner[j], 'notch');
  }
  for (const [j, s] of stations.entries()) if (j === 0 || j === stations.length - 1 || s.r !== stations[j - 1]?.r || s.r !== stations[j + 1]?.r) rim(outer[j], 'base');
  return makeSolid({ ...bounds(faces), faces, edges });
}

const cylinder = ([x, y, z], axis, r, low, high) => {
  const q = [x, y, z].filter((_, i) => i !== axis);
  const t = [x, y, z][axis];
  return Math.max(Math.hypot(...q) - r, low - t, t - high);
};
const box = (p, lo, hi) => Math.max(...p.flatMap((x, i) => [lo[i] - x, x - hi[i]]));

// A tetrahedral sampling of the zero surface keeps the branches and holes connected.
function sampled(field, ranges, count) {
  const faces = [];
  const cubes = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
  const tetrahedra = [[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]];
  const nodes = ranges.map(([l,h], i) => Array.from({ length: count[i] + 1 }, (_, j) => l + (h-l)*j/count[i] + .00021));
  for (let x = 0; x < count[0]; x++) for (let y = 0; y < count[1]; y++) for (let z = 0; z < count[2]; z++) {
    const p = cubes.map(q => [nodes[0][x+q[0]],nodes[1][y+q[1]],nodes[2][z+q[2]]]);
    const f = p.map(field);
    if (f.every(v => v < 0) || f.every(v => v > 0)) continue;
    for (const t of tetrahedra) {
      const a = t.filter(i => f[i] < 0), b = t.filter(i => f[i] >= 0);
      if (!a.length || !b.length) continue;
      const edge = (i,j) => add(lerp(p[i],p[j],f[i]/(f[i]-f[j])),offset);
      const triangles = a.length === 2
        ? [[edge(a[0],b[0]),edge(a[0],b[1]),edge(a[1],b[1])],[edge(a[0],b[0]),edge(a[1],b[1]),edge(a[1],b[0])]]
        : [(a.length === 1 ? b.map(j => edge(a[0],j)) : a.map(i => edge(i,b[0])))];
      for (const p of triangles) {
        if (Math.hypot(...cross(sub(p[1],p[0]),sub(p[2],p[0]))) > EPS) faces.push(polygon(p));
      }
    }
  }
  return makeSolid({ ...bounds(faces), faces, edges: [] });
}

const branch = p => Math.max(
  Math.min(cylinder(p, 0, 15, -30, 30), cylinder(p, 2, 9, 0, 22)),
  -Math.min(cylinder(p, 0, 11, -35, 35), cylinder(p, 2, 6, 1, 25)),
);
function fork(p) {
  const shaft = [p[0] + 23, p[1], p[2]];
  const base = box(p, [-24,-14,-6], [31,14,1]);
  const slot = box(p, [6,-6,-8], [33,6,2]);
  return Math.max(Math.min(cylinder(shaft, 2, 14, -6, 15), Math.max(base, -slot)), -cylinder(shaft, 2, 7, -9, 18));
}
export function sectionExample(id) {
  if (id === 'fig-1') {
    const stations = [[-32,18],[-26,18],[-26,13],[22,13],[22,19],[31,19]].map(([x,r]) => ({ p: [x,0,0], n: [1,0,0], r, bore: 9 }));
    return { solid: tube(stations), cut: plane([1,0,0], add(offset, [25,0,0])), alternateCut: plane([1,0,0], add(offset, [-29,0,0])) };
  }
  if (id === 'fig-2') return { solid: sampled(branch, [[-32,33],[-16,17],[-16,23]],[18,15,17]), cut: plane([0,1,0], add(offset,[0,.04,0])) };
  if (id === 'fig-3') return { solid: sampled(fork, [[-38,32],[-15,15],[-7,16]], [22,14,11]), cut: plane([0,1,0], add(offset,[0,.04,0])) };
  const elbow = Array.from({ length: 11 }, (_, i) => {
    const a = Math.PI / 2 * i / 10;
    return { p: [22 - 22 * Math.cos(a), 0, -1 + 22 * Math.sin(a)], n: [Math.sin(a),0,Math.cos(a)], r: 10, bore: 6 };
  });
  const stations = [
    ...[[-24,16],[-18,16],[-18,10]].map(([z,r]) => ({ p:[0,0,z], n:[0,0,1], r, bore:6 })), ...elbow,
    ...[[27,10],[27,15],[32,15]].map(([x,r]) => ({ p:[x,0,21], n:[1,0,0], r, bore:6 })),
  ];
  return { solid: tube(stations), cut: plane([1,0,0], add(offset,[29,0,21])), alternateCut: plane([0,0,1], add(offset,[0,0,-21])) };
}
