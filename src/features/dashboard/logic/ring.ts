export const RING = {
  radius: 72.7,
  thickness: 24.5,
  /** Degrees a round end adds past its arc, plus half the gap between slices. */
  cap: ((24.5 / 2 / 72.7) * 180) / Math.PI + 0.35,
} as const;

/** Smallest slice that still has room for both round ends and an icon. */
const MIN_SLICE = 26;

/** Start and end of each slice in degrees, clockwise from the top. Tiny slices are widened so they stay visible. */
export const sliceAngles = (values: number[]): [number, number][] => {
  const total = values.reduce((s, v) => s + v, 0);
  if (total <= 0) return values.map(() => [0, 0]);
  const natural = values.map((v) => (v / total) * 360);
  const small = natural.map((a) => a < MIN_SLICE);
  const spare = 360 - small.filter(Boolean).length * MIN_SLICE;
  const large = natural.reduce((s, a, i) => (small[i] ? s : s + a), 0);
  let at = 0;
  return natural.map((a, i) => {
    const from = at;
    at += small[i] ? MIN_SLICE : (a / large) * spare;
    return [from, at];
  });
};

export const pointAt = (angle: number, radius: number = RING.radius): [number, number] => {
  const a = (angle * Math.PI) / 180;
  return [Math.sin(a) * radius, -Math.cos(a) * radius];
};

export const arcPath = (from: number, to: number) => {
  const [x1, y1] = pointAt(from);
  const [x2, y2] = pointAt(to);
  return `M${x1} ${y1}A${RING.radius} ${RING.radius} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`;
};

/** The largest slices, with everything after them added together. */
export const topSlices = <T extends { value: number }>(items: T[], count: number, other: (value: number) => T): T[] => {
  const sorted = items.filter((i) => i.value > 0).sort((a, b) => b.value - a.value);
  if (sorted.length <= count) return sorted;
  return [...sorted.slice(0, count - 1), other(sorted.slice(count - 1).reduce((s, i) => s + i.value, 0))];
};
