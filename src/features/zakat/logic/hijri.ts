import umalqura from '@umalqura/core';
import { addDays, makeDate, toISODate, toLocalDate, type ISODate } from '@/core/dates/dates';

export interface HijriDate {
  year: number;
  month: number;
  day: number;
}

/**
 * Converts using the Umm al-Qura calendar. `offset` shifts the Hijri date by whole days to
 * match a country that follows its own moon sighting.
 */
export const toHijri = (date: ISODate, offset = 0): HijriDate => {
  const h = umalqura(toLocalDate(addDays(date, offset)));
  return { year: h.hy, month: h.hm, day: h.hd };
};

export const fromHijri = ({ year, month, day }: HijriDate, offset = 0): ISODate =>
  addDays(toISODate(umalqura(year, month, day, 12, 0, 0).date), -offset);

export const hijriMonthLength = (year: number, month: number): number =>
  umalqura.$.getDaysInMonth(year, month);

export type YearType = 'lunar' | 'solar';

/** Same day one year later. Day 30 becomes 29 when that Hijri month is shorter. */
export const hawlDueDate = (start: ISODate, yearType: YearType, offset = 0): ISODate => {
  if (yearType === 'solar') {
    const [y, m, d] = start.split('-').map(Number);
    return m === 2 && d === 29 ? makeDate(y + 1, 2, 28) : makeDate(y + 1, m, d);
  }
  const h = toHijri(start, offset);
  const day = Math.min(h.day, hijriMonthLength(h.year + 1, h.month));
  return fromHijri({ year: h.year + 1, month: h.month, day }, offset);
};
