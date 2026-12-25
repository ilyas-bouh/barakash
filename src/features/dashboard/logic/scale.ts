import { addDays, diffDays, type ISODate } from '@/core/dates/dates';

/**
 * Chart geometry. These helpers use ordinary numbers because they only place pixels and axis
 * labels. Amounts shown as text always come from integer minor units.
 */
export const toMajor = (minor: number, exponent: number) => minor / 10 ** exponent;

const niceStep = (rough: number): number => {
  const power = 10 ** Math.floor(Math.log10(rough));
  const unit = rough / power;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * power;
};

export interface Scale {
  min: number;
  max: number;
  step: number;
  sections: number;
}

/** Round axis limits that contain every value. */
export const niceScale = (values: number[], fromZero: boolean, sections = 4): Scale => {
  let low = Math.min(...values, ...(fromZero ? [0] : []));
  let high = Math.max(...values, ...(fromZero ? [0] : []));
  if (low === high) {
    const pad = Math.abs(high) * 0.1 || 1;
    low = fromZero ? Math.min(low, 0) : low - pad;
    high += pad;
  }
  const step = niceStep((high - low) / sections);
  const min = Math.floor(low / step) * step;
  const max = Math.ceil(high / step) * step;
  return { min, max, step, sections: Math.round((max - min) / step) };
};

/** Short axis label: 1500 becomes 1.5K. */
export const compact = (value: number): string => {
  const abs = Math.abs(value);
  const sign = value < 0 ? '\u2212' : '';
  const short = (n: number) => String(Number(n.toFixed(n < 10 ? 1 : 0)));
  if (abs >= 1_000_000_000) return `${sign}${short(abs / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${sign}${short(abs / 1_000_000)}M`;
  if (abs >= 10_000 || (abs >= 1_000 && abs % 1_000 !== 0)) return `${sign}${short(abs / 1_000)}K`;
  if (abs >= 1_000) return `${sign}${abs / 1_000}K`;
  return `${sign}${Number(abs.toFixed(2))}`;
};

/** Up to `count` evenly spaced dates that always include both ends. */
export const sampleDates = (from: ISODate, to: ISODate, count: number): ISODate[] => {
  const days = diffDays(from, to);
  if (days <= 0) return [to];
  const steps = Math.min(days, count - 1);
  return Array.from({ length: steps + 1 }, (_, i) => addDays(from, Math.round((days * i) / steps)));
};
