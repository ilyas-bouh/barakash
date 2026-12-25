import { div, frac, mul, parseDecimal, type Frac } from '@/core/money/fraction';
import { fracToMinor } from '@/core/money/money';

export const KARATS = [24, 22, 21, 18, 14] as const;
export type Karat = (typeof KARATS)[number];

/** Silver fineness in parts per 10,000: 9250 is 92.5% (sterling). */
export const SILVER_FINENESS = [9999, 9990, 9250, 9000, 8000] as const;

/** Milligrams in one troy ounce: 31,103.4768. */
const MG_PER_OUNCE = frac(311_034_768n, 10_000n);

/** price24k = priceK * 24 / K */
export const price24k = (pricePerGram: Frac, karat: number): Frac =>
  mul(pricePerGram, frac(24, karat));

export const convertKarat = (pricePerGram: Frac, from: number, to: number): Frac =>
  mul(price24k(pricePerGram, from), frac(to, 24));

/** Pure gold in grams = weight * K / 24 */
export const pureGoldGrams = (weightMg: number, karat: number): Frac =>
  frac(BigInt(weightMg) * BigInt(karat), 24_000n);

export const pureSilverGrams = (weightMg: number, fineness: number): Frac =>
  frac(BigInt(weightMg) * BigInt(fineness), 10_000_000n);

export interface MetalPrice {
  /** Price per gram in major units, exactly as entered. */
  price: string;
  /** Karat the price was quoted for. Null for silver, which is quoted pure. */
  karat: number | null;
}

export const goldValue = (weightMg: number, karat: number, quote: MetalPrice, exponent: number) =>
  fracToMinor(
    mul(pureGoldGrams(weightMg, karat), price24k(parseDecimal(quote.price), quote.karat ?? 24)),
    exponent,
  );

export const silverValue = (weightMg: number, fineness: number, quote: MetalPrice, exponent: number) =>
  fracToMinor(mul(pureSilverGrams(weightMg, fineness), parseDecimal(quote.price)), exponent);

export const cryptoValue = (quantity: string, unitPrice: string, exponent: number) =>
  fracToMinor(mul(parseDecimal(quantity), parseDecimal(unitPrice)), exponent);

/** Converts a market price per troy ounce in one currency to a price per gram in another. */
export const ouncePriceToGram = (perOunce: string, rate: string): Frac =>
  div(mul(mul(parseDecimal(perOunce), parseDecimal(rate)), frac(1000)), MG_PER_OUNCE);

/** The gold karat and silver fineness that prices are shown and entered in. */
export const GOLD_KARAT = 18;
export const SILVER_925 = 9250;

/** A stored quote as shown to the user: 18K gold per gram, 925 silver per gram, or one coin. */
export const shownPrice = (kind: 'gold' | 'silver' | 'crypto', quote: MetalPrice): Frac => {
  const price = parseDecimal(quote.price);
  if (kind === 'gold') return convertKarat(price, quote.karat ?? 24, GOLD_KARAT);
  return kind === 'silver' ? mul(price, frac(SILVER_925, 10_000)) : price;
};

/** Silver is stored pure, so a typed 925 price is converted first. */
export const pureSilverPrice = (price925: string): Frac => mul(parseDecimal(price925), frac(10_000, SILVER_925));
