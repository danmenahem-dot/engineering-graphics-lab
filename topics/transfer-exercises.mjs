import { VIEW_EYE, dist, kEye, projector } from '../core/geometry.mjs?v=0cfa527637';
import { cellFaces, solidFromFaces } from '../core/solid-faces.mjs?v=0cfa527637';
import { projectionStrokes } from './isometry-k/bracket-walkthrough.mjs?v=0cfa527637';

const level = value => () => value;
const rising = x => 49 + (x - 26) * 23 / 21;
const wedge = x => 10 + (x - 15) * 44 / 75;
const between = (value, lo, hi) => value > lo && value < hi;
const profiles = [
  { x: [12, 26, 47, 56, 72, 82], y: [14, 22, 35, 48, 60, 67], section(x, y) {
    if (x < 26 || !between(y, 22, 60)) return [{ bottom: level(10), top: level(32), part: 'base' }];
    const pocket = between(x, 56, 72) && between(y, 35, 48);
    return [{ bottom: level(10), top: pocket ? level(53) : x < 47 ? rising : level(72), part: pocket ? 'pocket' : 'body' }];
  } },
  { x: [15, 90], y: [22, 59.5], section: () => [{ bottom: level(10), top: wedge, part: 'body' }] },
];
// These solids are additions for transfer practice, independent of the lecturer's three exercises.
const scenes = new Map();
export function transferDiagram(index) {
  if (scenes.has(index)) return scenes.get(index);
  const { x, y, section } = profiles[index];
  const solid = solidFromFaces({ W: x.at(-1), D: y.at(-1), H: 72 }, cellFaces(x, y, section));
  const P = projector(solid);
  const faces = solid.faces.map(f => ({ v: f.v, style: 'smooth-surface', views: ['space'] }));
  const lines = solid.edges.map(e => ({ ...e, style: 'guide', views: ['space'] }));
  for (const [view, eye] of [...Object.entries(VIEW_EYE), ['space', kEye('left')]]) {
    if (view === 'space') continue;
    for (const { a, b, vis } of projectionStrokes(solid, view, solid.edges)) {
      if (dist(P[view](a), P[view](b)) > 1e-6) lines.push({ a, b, style: vis ? 'object' : 'hidden', views: [view] });
    }
  }
  const points = index === 0
    ? [{ name: 'F', p: [56, 35, 72] }, { name: 'G', p: [56, 35, 53] }, { name: 'L', p: [26, 22, 49] }, { name: 'M', p: [47, 22, 72] }]
    : [{ name: 'A', p: [15, 22, 10] }, { name: 'B', p: [90, 22, 10] }, { name: 'C', p: [90, 22, 54] }];
  const data = { faces, lines, points };
  scenes.set(index, data);
  return data;
}
