import { compact, niceScale, sampleDates } from '../logic/scale';

test('axis limits are round and contain every value', () => {
  expect(niceScale([120, 870], true)).toMatchObject({ min: 0, max: 1000, step: 500 });
  const s = niceScale([10_400, 11_200], false);
  expect(s.min).toBeLessThanOrEqual(10_400);
  expect(s.max).toBeGreaterThanOrEqual(11_200);
  expect(niceScale([-300, 500], true).min).toBeLessThanOrEqual(-300);
});

test('a flat line still gets a usable axis', () => {
  const s = niceScale([500, 500], false);
  expect(s.max).toBeGreaterThan(s.min);
  expect(niceScale([0, 0], true).sections).toBeGreaterThan(0);
});

test('axis labels are short', () => {
  expect([0, 500, 1000, 1500, 25_000, 1_200_000].map(compact)).toEqual(['0', '500', '1K', '1.5K', '25K', '1.2M']);
});

test('sampled dates include both ends without repeats', () => {
  const dates = sampleDates('2027-01-01', '2027-12-31', 13);
  expect(dates[0]).toBe('2027-01-01');
  expect(dates.at(-1)).toBe('2027-12-31');
  expect(new Set(dates).size).toBe(13);
  expect(sampleDates('2027-01-01', '2027-01-03', 13)).toHaveLength(3);
  expect(sampleDates('2027-01-01', '2027-01-01', 13)).toEqual(['2027-01-01']);
});
