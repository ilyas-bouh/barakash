import { frac, mul, normalizeDecimalInput, parseDecimal, roundFrac, toSafeNumber, type Frac } from './fraction';

export interface Currency {
  code: string;
  exponent: number;
}

/** Currencies offered in settings, with their number of decimal places. */
export const CURRENCIES: readonly Currency[] = [
  { code: 'MAD', exponent: 2 },
  { code: 'EUR', exponent: 2 },
  { code: 'USD', exponent: 2 },
  { code: 'GBP', exponent: 2 },
  { code: 'CAD', exponent: 2 },
  { code: 'CHF', exponent: 2 },
  { code: 'SAR', exponent: 2 },
  { code: 'AED', exponent: 2 },
  { code: 'QAR', exponent: 2 },
  { code: 'EGP', exponent: 2 },
  { code: 'DZD', exponent: 2 },
  { code: 'TRY', exponent: 2 },
  { code: 'TND', exponent: 3 },
  { code: 'KWD', exponent: 3 },
  { code: 'XOF', exponent: 0 },
  { code: 'JPY', exponent: 0 },
];

export const currencyByCode = (code: string): Currency =>
  CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];

/** Largest amount accepted from a form: keeps every sum far inside the safe integer range. */
export const MAX_AMOUNT_MINOR = 1_000_000_000_000;

/** Converts a value in major units to integer minor units, rounding once. */
export const fracToMinor = (value: Frac, exponent: number): number =>
  toSafeNumber(roundFrac(mul(value, frac(10n ** BigInt(exponent)))));

/** Parses typed text to minor units. Returns null when invalid, too precise or too large. */
export const parseAmount = (input: string, exponent: number): number | null => {
  const text = normalizeDecimalInput(input);
  if (text === null) return null;
  const decimals = text.split('.')[1]?.replace(/0+$/, '') ?? '';
  if (decimals.length > exponent) return null;
  const minor = roundFrac(mul(parseDecimal(text), frac(10n ** BigInt(exponent))));
  return minor > BigInt(MAX_AMOUNT_MINOR) ? null : Number(minor);
};

/** Plain text for an input field or a CSV cell: 123450 becomes "1234.50". */
export const minorToPlain = (minor: number, exponent: number): string => {
  const digits = Math.abs(minor).toString().padStart(exponent + 1, '0');
  const sign = minor < 0 ? '-' : '';
  if (exponent === 0) return sign + digits;
  return `${sign}${digits.slice(0, -exponent)}.${digits.slice(-exponent)}`;
};

export type AppLanguage = 'en' | 'fr' | 'ar';

const SEPARATORS: Record<AppLanguage, { group: string; decimal: string }> = {
  en: { group: ',', decimal: '.' },
  fr: { group: '\u202f', decimal: ',' },
  ar: { group: ',', decimal: '.' },
};

export interface FormatOptions {
  /** Show a plus sign on positive amounts. */
  signed?: boolean;
  /** Drop the currency code. */
  bare?: boolean;
  /** Drop decimals when they are all zero. */
  trim?: boolean;
}

export const formatMoney = (
  minor: number,
  currency: Currency,
  language: AppLanguage,
  options: FormatOptions = {},
): string => {
  const { group, decimal } = SEPARATORS[language];
  const [whole, rest] = minorToPlain(Math.abs(minor), currency.exponent).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, group);
  const showRest = rest !== undefined && !(options.trim && /^0+$/.test(rest));
  const sign = minor < 0 ? '\u2212' : options.signed && minor > 0 ? '+' : '';
  const number = `${sign}${grouped}${showRest ? decimal + rest : ''}`;
  const text = options.bare ? number : `${number}\u00a0${currency.code}`;
  // Isolate numbers so the sign and code keep their order inside Arabic text.
  return language === 'ar' ? `\u2066${text}\u2069` : text;
};

/** Whole-number percentage of part in total, rounded down so 99.9% never reads as 100%. */
export const percentOf = (part: number, total: number): number => {
  if (total <= 0) return part > 0 ? 100 : 0;
  return Number((BigInt(part) * 100n) / BigInt(total));
};
