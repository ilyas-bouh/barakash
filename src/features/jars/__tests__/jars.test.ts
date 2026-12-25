import { planJar } from '../logic/jars';

test('suggests a contribution that reaches the target in time', () => {
  const plan = planJar(100000, 1000000, '2027-10-10', '2027-01-10');
  expect(plan).toMatchObject({ remaining: 900000, monthsLeft: 9, monthly: 100000, percent: 10 });
});

test('rounds the contribution up so the target is never missed', () => {
  const plan = planJar(0, 100, '2027-04-10', '2027-01-10');
  expect(plan.monthly).toBe(34);
  expect(plan.monthly! * plan.monthsLeft!).toBeGreaterThanOrEqual(100);
});

test('handles no deadline, a reached target and a missed deadline', () => {
  expect(planJar(50, 100, null, '2027-01-10')).toMatchObject({ monthly: null, overdue: false });
  expect(planJar(120, 100, '2027-02-10', '2027-01-10')).toMatchObject({ reached: true, percent: 100, monthly: null });
  expect(planJar(50, 100, '2027-01-01', '2027-01-10')).toMatchObject({ overdue: true, monthly: null });
});
