import { monthlyCost, nextAfter, nextOnOrAfter, occurrencesBetween, yearlyCost, type Schedule } from '../logic/recurring';

const monthly: Schedule = { frequency: 'monthly', every: 1, anchorDate: '2027-01-31', endDate: null };

test('month-end schedules return to the original day', () => {
  expect(occurrencesBetween(monthly, '2027-01-01', '2027-04-30')).toEqual([
    '2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30',
  ]);
});

test('catches up every missed date once', () => {
  expect(occurrencesBetween({ ...monthly, anchorDate: '2027-01-05' }, '2027-02-05', '2027-04-20')).toEqual([
    '2027-02-05', '2027-03-05', '2027-04-05',
  ]);
});

test('stops at the end date', () => {
  const s = { ...monthly, anchorDate: '2027-01-05', endDate: '2027-02-10' };
  expect(nextAfter(s, '2027-01-05')).toBe('2027-02-05');
  expect(nextAfter(s, '2027-02-05')).toBeNull();
});

test('weekly, yearly and multi-month schedules', () => {
  expect(nextAfter({ ...monthly, frequency: 'weekly', every: 2, anchorDate: '2027-01-01' }, '2027-01-01')).toBe('2027-01-15');
  expect(nextAfter({ ...monthly, frequency: 'yearly', anchorDate: '2028-02-29' }, '2028-02-29')).toBe('2029-02-28');
  expect(nextOnOrAfter({ ...monthly, every: 3, anchorDate: '2027-01-15' }, '2027-02-01')).toBe('2027-04-15');
});

test('compares subscriptions by yearly and monthly cost', () => {
  expect(yearlyCost(5000, { frequency: 'monthly', every: 1 })).toBe(60000);
  expect(yearlyCost(5000, { frequency: 'monthly', every: 3 })).toBe(20000);
  expect(monthlyCost(120000, { frequency: 'yearly', every: 1 })).toBe(10000);
});
