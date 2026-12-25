import { addDays, diffDays, makeDate, parts, type ISODate } from './dates';

export interface Period {
  start: ISODate;
  end: ISODate;
}

/** The budget month that contains `date` when months begin on `startDay` (1 to 28). */
export const periodContaining = (date: ISODate, startDay: number): Period => {
  const { y, m, d } = parts(date);
  const base = y * 12 + (m - 1) - (d < startDay ? 1 : 0);
  const at = (index: number) => makeDate(Math.floor(index / 12), (index % 12) + 1, startDay);
  return { start: at(base), end: addDays(at(base + 1), -1) };
};

/**
 * The period after `previous`. If the start day was changed, this period stretches or shrinks
 * to reach the new day, and never lasts less than 15 days.
 */
export const nextPeriod = (previous: Period, startDay: number): Period => {
  const start = addDays(previous.end, 1);
  let end = periodContaining(start, startDay).end;
  if (diffDays(start, end) + 1 < 15) end = periodContaining(addDays(end, 1), startDay).end;
  return { start, end };
};

export const previousPeriod = (next: Period, startDay: number): Period => {
  const end = addDays(next.start, -1);
  const { start } = periodContaining(end, startDay);
  if (diffDays(start, end) + 1 >= 15) return { start, end };
  return { start: periodContaining(addDays(start, -1), startDay).start, end };
};

export const isValidStartDay = (day: number) => Number.isInteger(day) && day >= 1 && day <= 28;

