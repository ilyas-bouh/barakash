/** Calendar dates are plain 'YYYY-MM-DD' strings, so time zones can never shift them. */
export type ISODate = string;

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

export const makeDate = (year: number, month: number, day: number): ISODate =>
  `${pad(year, 4)}-${pad(month)}-${pad(day)}`;

export const parts = (date: ISODate) => {
  const [y, m, d] = date.split('-').map(Number);
  return { y, m, d };
};

export const isISODate = (text: unknown): text is ISODate => {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const { y, m, d } = parts(text);
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
};

export const daysInMonth = (year: number, month: number): number =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();

const toUTC = (date: ISODate) => {
  const { y, m, d } = parts(date);
  return Date.UTC(y, m - 1, d);
};

const fromUTC = (ms: number): ISODate => {
  const d = new Date(ms);
  return makeDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
};

const DAY = 86_400_000;

export const addDays = (date: ISODate, days: number): ISODate => fromUTC(toUTC(date) + days * DAY);

export const diffDays = (from: ISODate, to: ISODate): number =>
  Math.round((toUTC(to) - toUTC(from)) / DAY);

/** Adds months and keeps `day` when the month is long enough, otherwise uses its last day. */
export const addMonths = (date: ISODate, months: number, day = parts(date).d): ISODate => {
  const { y, m } = parts(date);
  const index = y * 12 + (m - 1) + months;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return makeDate(year, month, Math.min(day, daysInMonth(year, month)));
};

/** Local calendar date on this phone. */
export const toISODate = (d: Date): ISODate =>
  makeDate(d.getFullYear(), d.getMonth() + 1, d.getDate());

export const today = (): ISODate => toISODate(new Date());

/** Local Date at a given hour, for pickers and reminders. */
export const toLocalDate = (date: ISODate, hour = 12): Date => {
  const { y, m, d } = parts(date);
  return new Date(y, m - 1, d, hour, 0, 0, 0);
};

export const minDate = (a: ISODate, b: ISODate) => (a < b ? a : b);
export const maxDate = (a: ISODate, b: ISODate) => (a > b ? a : b);

/** Months from one date to another, counting a started month as a full one. */
export const monthsUntil = (from: ISODate, to: ISODate): number => {
  if (to <= from) return 0;
  let months = 0;
  while (addMonths(from, months) < to) months += 1;
  return months;
};
