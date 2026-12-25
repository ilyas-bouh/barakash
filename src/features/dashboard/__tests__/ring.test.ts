import { sliceAngles, topSlices } from '../logic/ring';

test('slices fill the ring and tiny ones stay visible', () => {
  const angles = sliceAngles([9000, 900, 50, 50]);
  expect(angles[0][0]).toBe(0);
  expect(angles[3][1]).toBeCloseTo(360);
  for (const [from, to] of angles) expect(to - from).toBeGreaterThanOrEqual(26 - 1e-9);
});

test('slices keep their share when none is tiny', () => {
  expect(sliceAngles([50, 25, 25])).toEqual([[0, 180], [180, 270], [270, 360]]);
});

test('small categories are added together without losing money', () => {
  const items = [5, 0, 40, 30, 20, 10, 3].map((value) => ({ value }));
  const top = topSlices(items, 5, (value) => ({ value }));
  expect(top.map((s) => s.value)).toEqual([40, 30, 20, 10, 8]);
});
