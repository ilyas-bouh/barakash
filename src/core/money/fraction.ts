/** Exact arithmetic on BigInt fractions. No floating point is used for any amount. */
export interface Frac {
  n: bigint;
  d: bigint;
}

export const frac = (n: bigint | number, d: bigint | number = 1): Frac => {
  const nn = BigInt(n);
  const dd = BigInt(d);
  if (dd === 0n) throw new RangeError('Division by zero');
  return dd < 0n ? { n: -nn, d: -dd } : { n: nn, d: dd };
};

export const mul = (a: Frac, b: Frac): Frac => frac(a.n * b.n, a.d * b.d);
export const div = (a: Frac, b: Frac): Frac => frac(a.n * b.d, a.d * b.n);
export const add = (a: Frac, b: Frac): Frac => frac(a.n * b.d + b.n * a.d, a.d * b.d);

/** Rounds to the nearest integer, halves away from zero. */
export const roundFrac = ({ n, d }: Frac): bigint => {
  const negative = n < 0n;
  const abs = negative ? -n : n;
  const rounded = (abs * 2n + d) / (d * 2n);
  return negative ? -rounded : rounded;
};

export const toSafeNumber = (value: bigint): number => {
  const result = Number(value);
  if (!Number.isSafeInteger(result)) throw new RangeError('Amount is too large');
  return result;
};

const DECIMAL = /^-?\d+(\.\d+)?$/;

export const isDecimalString = (text: string): boolean => DECIMAL.test(text);

export const parseDecimal = (text: string): Frac => {
  if (!DECIMAL.test(text)) throw new SyntaxError(`Not a decimal: ${text}`);
  const [whole, fraction = ''] = text.split('.');
  return frac(BigInt(whole + fraction), 10n ** BigInt(fraction.length));
};

/** Writes a fraction as a decimal string with at most `places` digits. */
export const toDecimalString = (value: Frac, places: number): string => {
  const scaled = roundFrac(mul(value, frac(10n ** BigInt(places))));
  const negative = scaled < 0n;
  const digits = (negative ? -scaled : scaled).toString().padStart(places + 1, '0');
  const whole = digits.slice(0, digits.length - places);
  const rest = places ? digits.slice(-places).replace(/0+$/, '') : '';
  return `${negative ? '-' : ''}${whole}${rest ? `.${rest}` : ''}`;
};

const ARABIC_DIGITS = /[\u0660-\u0669\u06f0-\u06f9]/g;

/**
 * Turns what a person typed into a plain decimal string, or null if it is not a number.
 * Accepts a comma or dot as the decimal mark, spaces as grouping, and Arabic digits.
 */
export const normalizeDecimalInput = (input: string): string | null => {
  let text = input
    .replace(ARABIC_DIGITS, (c) => String(c.charCodeAt(0) & 0xf))
    .replace(/\u066b/g, '.')
    .replace(/[\s\u00a0\u202f\u066c]/g, '');
  const lastDot = text.lastIndexOf('.');
  const lastComma = text.lastIndexOf(',');
  if (lastDot >= 0 && lastComma >= 0) {
    const grouping = lastDot > lastComma ? ',' : '.';
    text = text.split(grouping).join('');
  }
  text = text.replace(',', '.');
  if (text.startsWith('.')) text = `0${text}`;
  if (text.endsWith('.')) text = text.slice(0, -1);
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  return text.replace(/^0+(?=\d)/, '');
};
