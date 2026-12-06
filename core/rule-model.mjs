// World coordinates for the experiments: x = width, y = depth, z = height.
const point = (p, name) => ({ p, name });
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const length = (a, b) => Math.hypot(...a.map((v, i) => b[i] - v));
const rad = degrees => degrees * Math.PI / 180;
const n = value => Number(value.toFixed(2));
const rectangle = (a, b, c, d) => [a, b, c, d];
export const VIEWS = {
  front: ([x,, z]) => [x, -z],
  top: ([x, y]) => [x, -y],
  side: ([, y, z]) => [-y, -z],
};

export function diagram(rule, value, planeView = 'top', edge = null) {
  const lines = [], faces = [], points = [];
  const line = (a, b, style = 'object', views) => lines.push({ a, b, style, views });
  const face = (v, style = 'surface', views) => faces.push({ v, style, views });
  const pins = (a, b) => points.push(point(a, 'A'), point(b, 'B'));
  const planes = () => {
    face(rectangle([0, 0, 0], [100, 0, 0], [100, 95, 0], [0, 95, 0]), 'plane-top', ['space']);
    face(rectangle([0, 95, 0], [100, 95, 0], [100, 95, 90], [0, 95, 90]), 'plane-front', ['space']);
    face(rectangle([100, 0, 0], [100, 95, 0], [100, 95, 90], [100, 0, 90]), 'plane-side', ['space']);
  };
  const rays = (p, ends = [[p[0], p[1], 0], [p[0], 95, p[2]], [100, p[1], p[2]]]) =>
    ends.forEach(q => line(p, q, 'guide', ['space']));
  let readout, miter, eye, plane, aux;
  const base = [15, 23, 22];
  const a = edge ? [edge.delta[0] < 0 ? 70 : 18, 23, edge.delta[2] < 0 ? 72 : 23] : base;
  switch (rule.demo) {
    case 'point': {
      const b = [46, 20 + value * 0.52, rule.id === 'coordinates' && value > 60 ? 42 + (value - 60) : 42];
      const c = [46, 20, 18];
      planes(); pins(c, b); rays(b);
      readout = `B = (${b.map(n).join(', ')}) · B₂ = (${b[0]}, ${b[2]})`;
      break;
    }
    case 'depth':
    case 'segment': {
      const b = rule.demo === 'segment'
        ? [a[0] + 52 * .8 * Math.cos(rad(value)), a[1] + 52 * Math.sin(rad(value)), a[2] + 52 * .6 * Math.cos(rad(value))]
        : edge ? [a[0] + edge.delta[0], a[1] + edge.delta[1] * (1 + Math.min(0, value) / 100) + Math.max(0, value) * .27, a[2] + edge.delta[2]]
          : [66, a[1] + value * .59, 61];
      planes(); pins(a, b); line(a, b); rays(a); rays(b);
      readout = `AB = ${n(length(a, b))} · A₂B₂ = ${n(length(VIEWS.front(a), VIEWS.front(b)))} · Δy = ${n(b[1] - a[1])}`;
      break;
    }
    case 'plane': {
      const h = 48 * Math.sin(rad(value)), d = 48 * Math.cos(rad(value));
      const transform = p => planeView === 'front' ? [p[0], p[2], p[1]]
        : planeView === 'side' ? [p[2], p[0], p[1]] : p;
      const surface = rectangle([22, 22, 16], [76, 22, 16], [76, 22 + d, 16 + h], [22, 22 + d, 16 + h]).map(transform);
      planes(); face(surface); surface.forEach((p, i) => points.push(point(p, 'ABCD'[i])));
      readout = `β = ${value}° · שטח הפאה = 2592 · שטח ההיטל ב־${{top:'Π₁',front:'Π₂',side:'Π₃'}[planeView]} = ${n(54 * d)}`;
      break;
    }
    case 'joint': {
      const offset = value * .55, y = 15 + offset;
      const wall = rectangle([14, 15, 12], [76, 15, 12], [76, 15, 61], [14, 15, 61]);
      face(wall); face(rectangle([14, y, 12], [76, y, 12], [76, y + 28, 12], [14, y + 28, 12]), 'plane-top');
      line(wall[0], wall[1], offset ? 'guide' : 'object'); pins(wall[0], wall[1]);
      readout = offset ? 'המישורים נחתכים, אך הפאות המוגבלות הופרדו. אין שפה משותפת.' : 'הפאות נוגעות לאורך AB. כאן יש קצה.';
      break;
    }
    case 'fold': {
      const angle = rad(value);
      const unfoldTop = ([x, y]) => [x, y * Math.cos(angle), -y * Math.sin(angle)];
      const unfoldSide = ([y, z]) => [80 + y * Math.sin(angle), y * Math.cos(angle), z];
      face(rectangle([0, 0, 0], [80, 0, 0], [80, 0, 65], [0, 0, 65]), 'plane-front', ['space']);
      face([[0, 0], [80, 0], [80, 52], [0, 52]].map(unfoldTop), 'plane-top', ['space']);
      face([[0, 0], [52, 0], [52, 65], [0, 65]].map(unfoldSide), 'plane-side', ['space']);
      const b = [45, 32, 41], f = [b[0], 0, b[2]], t = unfoldTop(b), s = unfoldSide([b[1], b[2]]);
      points.push(point(b, 'B'), ...[[f, 'B₂'], [t, 'B₁'], [s, 'B₃']].map(([p, name]) => ({ p, name, views: ['space'] })));
      line(f, t, 'guide', ['space']); line(f, s, 'guide', ['space']); line(b, f, 'guide', ['space']);
      readout = value === 90 ? 'הלוחות על דף אחד. Π₁ למטה, Π₃ מימין.' : `זווית פתיחת הלוחות ${value}°`;
      break;
    }
    case 'miter': {
      const depth = rule.id === 'miter' ? 28 : 12 + value * .34, angle = rule.id === 'miter' ? value : 45;
      const b = [46, 94 - depth, 44];
      planes(); points.push(point(b, 'B')); rays(b);
      miter = { depth, angle, out: depth / Math.tan(rad(angle)), z: b[2], x: b[0] };
      readout = `עומק מהציר ב־Π₁ = ${n(depth)} · הועתק ל־Π₃ = ${n(miter.out)}`;
      break;
    }
    case 'ambiguity': {
      const swap = value >= 50, depths = swap ? [72, 24] : [24, 72];
      pins([46, depths[0], 28], [46, depths[1], 62]);
      for (const p of points) { const q = p.p; rays(q); }
      readout = swap ? 'התאמה ב · הגובה הנמוך שויך לעומק הגדול' : 'התאמה א · הגובה הנמוך שויך לעומק הקטן';
      break;
    }
    case 'visibility': {
      const b = [78, 67, 77], start = [19, 67, 30], h = value;
      const wall = rectangle([10, 20, 0], [88, 20, 0], [88, 20, h], [10, 20, h]);
      const split = Math.min(1, Math.max(0, (h - start[2]) / (b[2] - start[2])));
      face(wall, 'blocker'); pins(start, b);
      const c = lerp(start, b, split);
      if (split > 0) line(start, c, 'hidden', ['space', 'front']);
      if (split < 1) line(c, b, 'object', ['space', 'front']);
      line(start, b, 'object', ['top', 'side']);
      if (split > 0 && split < 1) points.push(point(c, 'S'));
      for (const t of [.16, .48, .86]) {
        const p = lerp(start, b, t), q = [p[0], 20, p[2]], eye = [p[0], -12, p[2]];
        line(eye, q, 'ray', ['space', 'top', 'side']);
        line(q, p, t < split ? 'hidden' : 'ray', ['space', 'top', 'side']);
        if (t < split) points.push({ p: q, name: '', style: 'blocked', views: ['space', 'top', 'side'] });
      }
      readout = `גובה הדופן ${h} · ${n(100 * split)}% מ־AB מוסתרים בחזית`;
      break;
    }
    case 'overlap': {
      const c = [16, 20, 35], d = [76, 20, 35], dz = value * .5;
      face(rectangle([12, 20, 12], [80, 20, 12], [80, 20, 35], [12, 20, 35]), 'blocker');
      line([c[0], 68, c[2] + dz], [d[0], 68, d[2] + dz], dz ? 'alternate' : 'hidden', dz ? undefined : ['space', 'top', 'side']);
      line(c, d); pins(c, d);
      readout = dz ? 'קצה אחורי גבוה מהדופן ולכן רואים שני קווים בחזית.' : 'שני הקווים חופפים בחזית. הקו הקרוב הרציף מקבל עדיפות.';
      break;
    }
    case 'iso':
    case 'scale':
    case 'build': {
      const origin = [0, 0, 0], x = [67, 0, 0], y = [0, 55, 0], z = [0, 0, 75];
      const sign = value < 50 ? -1 : 1;
      [[x, 'x'], [y, 'y'], [z, 'z']].forEach(([p, axis], i) => {
        const factor = [rule.demo === 'iso' && sign > 0 ? 1 : -1, -1, 1][i];
        const endpoint = p.map(v => v * factor * .71), negative = p.map(v => -v * factor * .79);
        line(origin, endpoint, axis); points.push(point(endpoint, '+' + axis));
        if (rule.demo === 'iso') { line(origin, negative, 'guide-' + axis); points.push(point(negative, '−' + axis)); }
      });
      if (rule.demo === 'iso') {
        eye = { az: 45 * sign, el: 35.264 };
        const toward = [sign * 48, -48, 48];
        line(toward, origin, 'arrow', ['front', 'top', 'side']);
        points.push({ p: toward, name: 'K', views: ['front', 'top', 'side'] });
        readout = sign < 0 ? 'K₁ ו־K₂ משמאל. התבונן בצירים משמאל.' : 'K₁ ו־K₂ מימין. התבונן בצירים מימין.';
      } else if (rule.demo === 'scale') {
        const full = value >= 50;
        eye = { az: -45, el: 35.264, scale: full ? Math.sqrt(1.5) : 1 };
        readout = `קטע בגודל 67 לאורך x נראה באיזומטריה באורך ${full ? 67 : n(67 * Math.sqrt(2 / 3))} · קנה מידה אחיד לצירים`;
      } else {
        const path = [origin, [47, 0, 0], [47, 37, 0], [47, 37, 62]];
        for (let i = 0; i < 3; i++) {
          const t = Math.max(0, Math.min(1, (value / 100) * 3 - i));
          if (t) line(path[i], lerp(path[i], path[i + 1], t), `guide-${'xyz'[i]}`);
          if (t >= 1) points.push(point(path[i + 1], ['U', 'V', 'B'][i]));
        }
        points.push(point(origin, 'A'));
        if (value === 100 && rule.id === 'iso-slope') line(origin, path[3]);
        readout = value === 100 ? 'B = (47, 37, 62) · שלוש המידות ידועות' : `שלב העברת ${value < 34 ? 'רוחב x' : value < 67 ? 'עומק y' : 'גובה z'}`;
      }
      break;
    }
    case 'section': {
      const ring = (h, x0, x1, y0, y1) => rectangle([x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]);
      const outer = h => ring(h, 12, 82, 14, 66), inner = h => ring(h, 34, 62, 28, 52);
      const walls = (a, b, style) => a.forEach((p, i) => face([p, a[(i + 1) % 4], b[(i + 1) % 4], b[i]], style));
      const annulus = (a, b, style) => walls(a, b, style);
      const height = Math.max(1, Math.min(87, value));
      walls(outer(0), outer(height), 'surface');
      walls(outer(height), outer(88), 'shell');
      if (height > 38) walls(inner(38), inner(height), 'surface');
      walls(inner(Math.max(height, 38)), inner(88), 'shell');
      annulus(outer(88), inner(88), 'shell');
      if (height > 38) annulus(outer(height), inner(height), 'cut');
      else face(outer(height), 'cut');
      plane = height > 38 ? [outer(height), inner(height)] : [outer(height)];
      readout = height > 38 ? `z = ${height} · החתך עובר בחלל. מופיע גבול פנימי.` : `z = ${height} · במפלס החתך נשאר חומר בכל המלבן.`;
      break;
    }
    case 'cut': {
      // Square pyramid cut by a plane perpendicular to Π₂. The slider tilts the trace about (50, z0).
      const apex = [50, 45, 80], base = [[20, 15, 0], [80, 15, 0], [80, 75, 0], [20, 75, 0]];
      const slope = Math.tan(rad(value)), z0 = 30, dir = [Math.cos(rad(value)), Math.sin(rad(value))];
      const ring = base.map(b => lerp(b, apex, (z0 + (b[0] - 50) * slope) / (80 - (50 - b[0]) * slope)));
      const loop = (v, draw) => v.forEach((p, i) => draw(p, v[(i + 1) % v.length]));
      const area = v => Math.abs(v.reduce((sum, [x, y], i) => sum + x * v[(i + 1) % v.length][1] - y * v[(i + 1) % v.length][0], 0)) / 2;
      loop(base, (p, q) => line(p, q, 'edge'));
      base.forEach(p => line(p, apex, 'edge'));
      face(ring, 'cut', ['space', 'top', 'side']);
      loop(ring, (p, q) => line(p, q, 'object', ['space', 'top', 'side']));
      line([15, 0, z0 - 35 * slope], [90, 0, z0 + 40 * slope], 'ray', ['front']);
      ring.forEach((p, i) => points.push(point(p, String(i + 1))));
      // Auxiliary view: station along the trace from Π₂, depth y from Π₁.
      const flat = ring.map(p => [50 + (p[0] - 50) * dir[0] + (p[2] - z0) * dir[1], p[1], 0]);
      if (rule.id === 'true-size') {
        aux = { lines: [], points: flat.map((p, i) => point(p, String(i + 1))) };
        loop(flat, (a, b) => aux.lines.push({ a, b, style: 'object' }));
        readout = `נטייה ${value}° · קטע 1–2: ${n(length(ring[0].slice(0, 2), ring[1].slice(0, 2)))} ב־Π₁, ${n(length(flat[0], flat[1]))} בגודל אמיתי · שטח: ${n(area(ring))} ב־Π₁, ${n(area(flat))} בגודל אמיתי`;
      } else readout = `נקודה 2: ב־Π₂ קוראים x = ${n(ring[1][0])} ו־z = ${n(ring[1][2])}. על הצלע שלה ב־Π₁ מתקבל y = ${n(ring[1][1])}. נקודה 3 מתלכדת איתה בחזית, ושם y = ${n(ring[2][1])}`;
      break;
    }
  }
  return { lines, faces, points, readout, miter, eye, plane, aux };
}

export function experimentControl(rule) {
  const details = {
    point: ['הזזת B', 0, 100], depth: ['הפרש עומק של B', 0, 100], segment: ['זווית בין AB ל־Π₂', 0, 90],
    plane: ['זווית הפאה ללוח', 0, 90], joint: ['הפרדה בין הרצפה לקיר', 0, 62], fold: ['פתיחת הלוחות', 0, 90],
    miter: rule.id === 'miter' ? ['זווית קו העזר', 20, 70] : ['עומק נקודת B₁', 0, 100],
    ambiguity: ['התאמה בין עומקים לגבהים', 0, 100, 100], visibility: ['גובה הדופן הקרובה', 5, 89],
    overlap: ['הגבהת הקצה האחורי', 0, 90], iso: ['צד ההסתכלות K', 0, 100, 100],
    build: ['התקדמות לאורך המסלול', 0, 100], scale: ['היטל מדויק או שרטוט באורכי צירים מלאים', 0, 100, 100],
    section: ['גובה מישור החתך', 1, 87], cut: ['נטיית מישור החיתוך A–A', 0, 40],
  };
  return details[rule.demo];
}
