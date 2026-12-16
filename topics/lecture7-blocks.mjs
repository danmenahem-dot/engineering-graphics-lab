import { solidFromFaces } from '../core/solid-faces.mjs?v=0cfa527637';

// Coordinates counted from the drawing grid. y increases from the near edge
// of Π₁ toward the fold. The x coordinate on the page in Π₃ is D − y.
const R = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];
const F = (outline, inner = []) => ({ outline, inner });
const S = (x, z, a, b) => [[x, z], [a, b]];
export const BLOCKS = [
  {
    id: 'grid-1', title: 'גוף 1 · שלושה מפלסים',
    stops: [[0, 6, 9], [0, 3, 6], [0, 2, 4, 5]],
    views: {
      front: F([[0, 0], [9, 0], [9, 5], [6, 5], [6, 4], [0, 4]], [S(0, 2, 6, 2), S(6, 2, 6, 4)]),
      side: F(R(6, 5), [S(6, 4, 3, 4), S(3, 4, 3, 2), S(3, 2, 0, 2)]),
      top: F(R(9, 6)),
    },
    clue: 'בחזית יש שבירה ברוחב 6, ובצד יש שבירה בעומק 3. בעל כרגע מצוירת מסגרת. חפש היכן מתחלק המשטח העליון למפלסים.',
    infer: 'מבט העל שומר רוחב ועומק. קפל בין מפלסים נשאר קו גם כשהפרש הגובה עצמו נבלע.',
    pick: (x, y, z) => z < (x >= 6 ? 5 : y >= 3 ? 4 : 2),
  },
  {
    id: 'grid-2', title: 'גוף 2 · מגרעת וכנפיים',
    stops: [[0, 3, 6, 9], [0, 2, 5], [0, 3, 6]],
    views: {
      front: F(R(9, 6), [S(0, 3, 3, 3), S(3, 0, 3, 3), S(6, 3, 6, 6), S(6, 3, 9, 3)]),
      side: F(R(5, 6), [S(2, 6, 2, 3), S(2, 3, 0, 3)]),
      top: F([[0, 0], [3, 0], [3, 2], [6, 2], [6, 0], [9, 0], [9, 5], [0, 5]]),
    },
    clue: 'ב־Π₁ יש שקע בשפה הקדמית. בחזית מופיע רק חלק מקווי המגע במפלס האמצעי. עקוב אחרי כל תחנת רוחב בשני ההיטלים.',
    infer: 'שקע במתאר מלמעלה מגביל את החומר לכל הגובה באזור הזה. שינוי בעומק החזית המצולם באותה משבצת מסביר כמה מהקווים הפנימיים.',
  },
  {
    id: 'grid-3', title: 'גוף 3 · מדרגות וחריץ צד',
    stops: [[0, 3, 6, 9], [0, 2, 5], [0, 2, 4, 6]],
    views: {
      front: F([[0, 0], [9, 0], [9, 6], [6, 6], [6, 4], [3, 4], [3, 2], [0, 2]], [S(3, 2, 9, 2), S(6, 4, 9, 4)]),
      side: F([[0, 0], [5, 0], [5, 6], [0, 6], [0, 4], [2, 4], [2, 2], [0, 2]]),
      top: F(R(9, 5), [S(6, 0, 6, 5)]),
    },
    clue: 'בצד יש פתח בין שני מפלסים, ובחזית רואים את שתי תחנות המדרגה. במבט העל יש רק תחנה פנימית אחת.',
    infer: 'בדוק היכן המדרגה פוגשת את עומק הפתח. משטח עליון יכול להסתיר קצה נמוך גם אם הפתח נראה בבירור בצד.',
    pick: (x, y, z) => z < (x < 3 ? 2 : x < 6 ? 4 : 6) && !(y < 2 && z >= 2 && z < 4),
  },
  {
    id: 'grid-4', title: 'גוף 4 · מתאר U ומדרגות',
    stops: [[0, 2, 7, 9], [0, 2, 6], [0, 3, 4, 5]],
    views: {
      front: F([[0, 0], [9, 0], [9, 5], [7, 5], [7, 4], [2, 4], [2, 3], [0, 3]], [S(7, 0, 7, 4)]),
      side: F(R(6, 5), [S(0, 3, 6, 3)]),
      top: F([[0, 0], [2, 0], [2, 2], [7, 2], [7, 0], [9, 0], [9, 6], [0, 6]], [S(2, 2, 2, 6), S(7, 2, 7, 6)]),
    },
    clue: 'בעל יש שקע בצורת U. בחזית נראה מפלס נוסף בין שני הרוחבים הפנימיים. בדוק האם דופן השקע נגמרת במפלס הראשון.',
    infer: 'כדי לאתר קצה במבט הצד משלבים את עומק דופן השקע בעל עם גובה המדרגה בחזית. לאחר מכן בודקים מי קרוב לצופה.',
    pick: (x, y, z) => z < (x < 2 ? 3 : x < 7 ? 4 : 5) && !(x >= 2 && x < 7 && y < 2),
  },
  {
    id: 'grid-5', title: 'גוף 5 · שני אגפים מדורגים',
    stops: [[0, 4, 8], [0, 2, 4, 6], [0, 3, 5]],
    views: {
      front: F(R(8, 5), [S(4, 0, 4, 5), S(0, 3, 4, 3)]),
      side: F([[0, 0], [6, 0], [6, 5], [2, 5], [2, 3], [0, 3]]),
      top: F([[0, 0], [4, 0], [4, 2], [8, 2], [8, 6], [0, 6]], [S(0, 4, 4, 4), S(4, 0, 4, 4)]),
    },
    clue: 'בעל שפת האגף הימני מתחילה עמוק יותר, והאגף השמאלי מחולק לשני מפלסים. בדוק איך שני הפרטים האלה מגיעים לצד.',
    infer: 'כשגובה שונה באותו עומק, מבט הצד נותן אנך. כשעומק משתנה בגובה קבוע, הוא נותן אופקי. אם הפאות ממשיכות באותו מפלס בלי קפל, אין ביניהן קצה.',
    pick: (x, y, z) => x < 4 ? z < (y < 4 ? 3 : 5) : y >= 2,
  },
];

const p2Axes = { front: [0, 2, 1], side: [1, 2, 0], top: [0, 1, 2] };
const pointIn = ([x, y], ring) => ring.reduce((inside, [a, b], i) => {
  const [c, d] = ring[(i + 1) % ring.length];
  return ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) !== inside;
}, false);
const key = point => point.join(',');
const endpoints = (x, y, axis, extent) => axis === 0 ? [[x, y], [x + extent, y]] : [[x, y], [x, y + extent]];
const between = (q, a, b) => q >= Math.min(a, b) && q <= Math.max(a, b);
const includes = ([a, b], [c, d]) => [c, d].every(p => (b[0] - a[0]) * (p[1] - a[1]) === (b[1] - a[1]) * (p[0] - a[0]) &&
  p.every((n, i) => between(n, a[i], b[i])));
const grid = stops => stops.map(q => q.slice(0, -1).map((a, i) => (a + q[i + 1]) / 2));
const loop = a => a.map((p, i) => [p, a[(i + 1) % a.length]]);
export const dataLines = ({ outline, inner }) => [...loop(outline), ...inner];

function indices(stops) {
  return grid(stops).reduce((rows, axis) => rows.flatMap(r => axis.map((_, i) => [...r, i])), [[]]);
}

function viewFor(block, name, candidates) {
  const axes = p2Axes[name], stopped = axes.map(i => block.stops[i]);
  const [u, v] = stopped, eye = name === 'top' ? -1 : 1;
  const near = new Map();
  for (const p of candidates) {
    const depth = p[axes[2]], loc = key(axes.slice(0, 2).map(i => p[i]));
    if (!near.has(loc) || depth * eye < near.get(loc) * eye) near.set(loc, depth);
  }
  const lines = [];
  for (let i = 0; i < u.length - 1; i++) for (let j = 0; j < v.length; j++) {
    if (near.get(key([i, j - 1])) !== near.get(key([i, j]))) lines.push(endpoints(u[i], v[j], 0, u[i + 1] - u[i]));
  }
  for (let i = 0; i < u.length; i++) for (let j = 0; j < v.length - 1; j++) {
    if (near.get(key([i - 1, j])) !== near.get(key([i, j]))) lines.push(endpoints(u[i], v[j], 1, v[j + 1] - v[j]));
  }
  return { near, lines, stopped };
}

function verify(block, candidates) {
  let additions = 0;
  for (const [view, given] of Object.entries(block.views)) {
    const { near, lines, stopped } = viewFor(block, view, candidates);
    for (const [p, stations] of indices(stopped.slice(0, 2)).map(i =>
      [i, i.map((x, axis) => (stopped[axis][x] + stopped[axis][x + 1]) / 2)])) {
      if (near.has(key(p)) !== pointIn(stations, given.outline)) return null;
    }
    const source = dataLines(given);
    const atomic = source.flatMap(([a, b]) => {
      const axis = a[0] === b[0] ? 1 : 0, range = stopped[axis].filter(x => between(x, a[axis], b[axis]));
      return range.slice(0, -1).map((val, i) => {
        const from = [...a], to = [...a];
        from[axis] = val; to[axis] = range[i + 1];
        return [from, to];
      });
    });
    if (atomic.some(line => !lines.some(seen => includes(seen, line)))) return null;
    additions += lines.filter(l => !source.some(s => includes(s, l))).length;
  }
  return additions;
}

function connected(cells) {
  if (!cells.length) return false;
  const pending = new Set(cells.map(key)), todo = [cells[0]];
  pending.delete(key(cells[0]));
  while (todo.length) {
    const p = todo.pop();
    for (let i = 0; i < 3; i++) for (const step of [-1, 1]) {
      const n = p.map((x, j) => i === j ? x + step : x);
      if (pending.delete(key(n))) todo.push(n);
    }
  }
  return !pending.size;
}

export function candidatesFor(block) {
  const { stops } = block, centers = grid(stops);
  const allowed = indices(stops).filter(p => Object.entries(block.views).every(([view, source]) =>
    pointIn(p2Axes[view].slice(0, 2).map(i => centers[i][p[i]]), source.outline)));
  const solutions = [];
  for (let mask = 1; mask < 2 ** allowed.length; mask++) {
    const cells = allowed.filter((_, i) => mask & (1 << i));
    const score = verify(block, cells);
    if (score === null || !connected(cells)) continue;
    const intended = block.pick && allowed.every((p, i) => !!(mask & (1 << i)) === block.pick(...p.map((v, j) => centers[j][v])));
    solutions.push({ cells, score, intended });
  }
  return solutions.sort((a, b) => Number(b.intended) - Number(a.intended) || a.score - b.score || b.cells.length - a.cells.length);
}

export const SCALE = 8;
const whole = q => q.map(x => SCALE * x);
export const world = p => whole(p);
export const ON_PAGE = { front: ([x,, z]) => [x, z], side: ([, y, z]) => [y, z], top: ([x, y]) => [x, y] };

export function blockSolid(block, cells) {
  const { stops } = block;
  const used = new Set(cells.map(key)), faces = [];
  for (const p of cells) for (let axis = 0; axis < 3; axis++) for (const step of [-1, 1]) {
    const neighbor = p.map((n, i) => i === axis ? n + step : n);
    if (used.has(key(neighbor))) continue;
    const [u, v] = [0, 1, 2].filter(i => i !== axis);
    const ring = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => {
      const ix = [...p]; ix[axis] += step === 1 ? 1 : 0; ix[u] += a; ix[v] += b;
      return whole(ix.map((n, i) => stops[i][n]));
    });
    faces.push({ v: ring, part: p[2] === 0 ? 'base' : p[2] === 1 ? 'slope' : 'rib' });
  }
  const [W, D, H] = whole(stops.map(s => s.at(-1)));
  return solidFromFaces({ W, D, H }, faces, () => 'base');
}
