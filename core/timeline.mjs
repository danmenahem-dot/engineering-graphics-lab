// ציר זמן טהור: (שלב, שניות בתוך השלב) → מה מוצג. המעבדה והסרטון משתמשים באותה פונקציה.
export const TR = 4.8;          // שניות להעברת מרחק אחת (פתיחה, נסיעה, סימון)
export const DRAW = 2.6;        // שניות לשרטוט הקווים
export const PHASES = { open: 0.36, travel: 0.72 };   // גבולות השלבים בתוך העברה
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

export function stepDuration(step) {
  const n = step.transfers.length;
  return n ? n * TR + (step.edges.length ? DRAW : 0) : step.edges.length ? DRAW + 1.4 : 4;
}
export function construction(steps, index, t) {
  const step = steps[index], n = step.transfers.length;
  const done = steps.slice(0, index);
  const out = {
    index, step, t, duration: stepDuration(step),
    doneEdges: done.flatMap(s => s.edges), doneTransfers: done.flatMap(s => s.transfers),
    current: null, drawing: [], q: 0, finished: false,
  };
  if (n && t < n * TR) {
    const j = Math.floor(clamp(t, 0, n * TR - 1e-6) / TR), u = clamp(t / TR - j);
    out.current = { ...step.transfers[j], j, n, u, phase: u < PHASES.open ? 'open' : u < PHASES.travel ? 'travel' : 'mark' };
    out.doneTransfers.push(...step.transfers.slice(0, j));
  } else {
    out.doneTransfers.push(...step.transfers);
    out.drawing = step.edges;
    const lead = n ? n * TR : step.edges.length ? 0.6 : 0;
    out.q = ease((t - lead) / (step.edges.length ? DRAW : 2));
  }
  out.finished = t >= out.duration - 1e-6;
  return out;
}
