import { addDays, addMonths, parts, type ISODate } from '@/core/dates/dates';

export type Frequency = 'weekly' | 'monthly' | 'yearly';

export interface Schedule {
  frequency: Frequency;
  /** Every N weeks, months or years. */
  every: number;
  /** First date. Its day is kept: 31 Jan is followed by 28 Feb, then 31 Mar. */
  anchorDate: ISODate;
  endDate: ISODate | null;
}

export const occurrence = (s: Schedule, index: number): ISODate => {
  const day = parts(s.anchorDate).d;
  if (s.frequency === 'weekly') return addDays(s.anchorDate, 7 * s.every * index);
  return addMonths(s.anchorDate, (s.frequency === 'yearly' ? 12 : 1) * s.every * index, day);
};

/** First occurrence on or after `from`, or null once the schedule has ended. */
export const nextOnOrAfter = (s: Schedule, from: ISODate): ISODate | null => {
  let index = 0;
  let date = occurrence(s, 0);
  while (date < from) date = occurrence(s, (index += 1));
  return s.endDate && date > s.endDate ? null : date;
};

export const nextAfter = (s: Schedule, date: ISODate) => nextOnOrAfter(s, addDays(date, 1));

/** Every occurrence from `from` to `to`, both included. */
export const occurrencesBetween = (s: Schedule, from: ISODate, to: ISODate): ISODate[] => {
  const dates: ISODate[] = [];
  let next = nextOnOrAfter(s, from);
  while (next && next <= to) {
    dates.push(next);
    next = nextAfter(s, next);
  }
  return dates;
};

/** Yearly cost, used to compare subscriptions with different billing periods. */
export const yearlyCost = (amountMinor: number, s: Pick<Schedule, 'frequency' | 'every'>): number => {
  const perYear = s.frequency === 'weekly' ? 52 : s.frequency === 'monthly' ? 12 : 1;
  return Math.round((amountMinor * perYear) / s.every);
};

export const monthlyCost = (amountMinor: number, s: Pick<Schedule, 'frequency' | 'every'>): number =>
  Math.round(yearlyCost(amountMinor, s) / 12);
