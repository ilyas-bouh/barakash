import { mul, parseDecimal, toDecimalString } from '@/core/money/fraction';
import { ouncePriceToGram } from '@/features/assets/logic/metals';

/** Turns a JSON number into a decimal string, writing out exponents such as 1e-7. */
export const numberToDecimal = (value: unknown): string | null => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null;
  const text = String(value);
  if (!text.includes('e')) return text;
  const [mantissa, exponent] = text.split('e');
  const power = Number(exponent);
  const ten = { n: 10n ** BigInt(Math.max(power, 0)), d: 10n ** BigInt(Math.max(-power, 0)) };
  return toDecimalString(mul(parseDecimal(mantissa), ten), 24);
};

const field = (json: unknown, key: string): unknown =>
  typeof json === 'object' && json !== null ? (json as Record<string, unknown>)[key] : undefined;

/** Price per gram of pure metal in the app's currency, from a USD price per troy ounce. */
export const readMetal = (json: unknown, usdRate: string): string | null => {
  const ounce = numberToDecimal(field(json, 'price'));
  return ounce && field(json, 'currency') === 'USD' ? toDecimalString(ouncePriceToGram(ounce, usdRate), 4) : null;
};

export const readRate = (json: unknown, currency: string): string | null =>
  currency === 'USD' ? '1' : numberToDecimal(field(field(json, 'rates'), currency));

/** Reads a coin price, converting from USD when the currency is not quoted directly. */
export const readCoin = (json: unknown, coinId: string, currency: string, usdRate: string | null): string | null => {
  const coin = field(json, coinId);
  const direct = numberToDecimal(field(coin, currency.toLowerCase()));
  if (direct) return direct;
  const usd = numberToDecimal(field(coin, 'usd'));
  return usd && usdRate ? toDecimalString(mul(parseDecimal(usd), parseDecimal(usdRate)), 12) : null;
};
