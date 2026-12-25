import { monthsUntil, type ISODate } from '@/core/dates/dates';
import { percentOf } from '@/core/money/money';

export interface JarPlan {
  remaining: number;
  percent: number;
  reached: boolean;
  /** Months left, counting a started month. Null without a deadline. */
  monthsLeft: number | null;
  /** Amount to add each month. Null without a deadline or when it has passed. */
  monthly: number | null;
  overdue: boolean;
}

export const planJar = (
  saved: number,
  target: number,
  deadline: ISODate | null,
  today: ISODate,
): JarPlan => {
  const remaining = Math.max(target - saved, 0);
  const reached = remaining === 0;
  const percent = Math.min(percentOf(Math.max(saved, 0), target), 100);
  if (!deadline) {
    return { remaining, percent, reached, monthsLeft: null, monthly: null, overdue: false };
  }
  const overdue = !reached && deadline <= today;
  const monthsLeft = monthsUntil(today, deadline);
  // Rounded up, so following the suggestion always reaches the target.
  const monthly = reached || overdue ? null : Math.ceil(remaining / monthsLeft);
  return { remaining, percent, reached, monthsLeft, monthly, overdue };
};
