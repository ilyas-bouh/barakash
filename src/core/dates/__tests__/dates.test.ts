import { addDays, addMonths, diffDays, isISODate, monthsUntil } from '../dates';
import { nextPeriod, periodContaining, previousPeriod } from '../periods';

test('date arithmetic handles month ends and leap years', () => {
  expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
  expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
  expect(addMonths('2027-02-28', 1, 31)).toBe('2027-03-31');
  expect(addMonths('2027-01-15', -1)).toBe('2026-12-15');
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(diffDays('2027-01-01', '2028-01-01')).toBe(365);
  expect(isISODate('2027-02-29')).toBe(false);
});

test('months until a date count a started month', () => {
  expect(monthsUntil('2027-01-10', '2027-01-20')).toBe(1);
  expect(monthsUntil('2027-01-10', '2027-04-10')).toBe(3);
  expect(monthsUntil('2027-01-10', '2027-04-11')).toBe(4);
  expect(monthsUntil('2027-01-10', '2027-01-10')).toBe(0);
});

test('periods follow a custom start day', () => {
  expect(periodContaining('2027-01-10', 25)).toEqual({ start: '2026-12-25', end: '2027-01-24' });
  expect(periodContaining('2027-01-25', 25)).toEqual({ start: '2027-01-25', end: '2027-02-24' });
  expect(periodContaining('2027-02-28', 1)).toEqual({ start: '2027-02-01', end: '2027-02-28' });
});

test('changing the start day leaves no gap, overlap or tiny period', () => {
  const jan = { start: '2027-01-01', end: '2027-01-31' };
  expect(nextPeriod(jan, 1)).toEqual({ start: '2027-02-01', end: '2027-02-28' });
  expect(nextPeriod(jan, 25)).toEqual({ start: '2027-02-01', end: '2027-02-24' });
  expect(nextPeriod(jan, 5)).toEqual({ start: '2027-02-01', end: '2027-03-04' });
  expect(previousPeriod(jan, 1)).toEqual({ start: '2026-12-01', end: '2026-12-31' });
});
