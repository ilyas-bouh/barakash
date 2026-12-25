import { frac, mul, parseDecimal, roundFrac, toSafeNumber, type Frac } from '@/core/money/fraction';
import { fracToMinor } from '@/core/money/money';
import { goldValue, price24k, silverValue } from '@/features/assets/logic/metals';
import type { YearType } from './hijri';

export const ENGINE_VERSION = 1;
export const NISAB_GOLD_GRAMS = 85;
export const NISAB_SILVER_GRAMS = 595;

/** 2.5% for a lunar year, 2.577% for a solar year, kept as exact fractions. */
export const ZAKAT_RATE: Record<YearType, Frac> = {
  lunar: frac(25, 1000),
  solar: frac(2577, 100_000),
};
export const ZAKAT_RATE_LABEL: Record<YearType, string> = { lunar: '2.5%', solar: '2.577%' };

export type NisabBasis = 'gold' | 'silver';

export interface GoldItem {
  id: string;
  name: string;
  weightMg: number;
  karat: number;
  jewelry: boolean;
}

export interface SilverItem {
  id: string;
  name: string;
  weightMg: number;
  fineness: number;
  jewelry: boolean;
}

export interface ZakatInput {
  exponent: number;
  /** Price per gram for any karat, in major units. Null if unknown. */
  goldPrice: { price: string; karat: number } | null;
  silverPrice: string | null;
  cash: number;
  savings: number;
  /** Jar money. It is part of the accounts, so cash and savings must exclude it. */
  jars: number;
  gold: GoldItem[];
  silver: SilverItem[];
  crypto: number;
  other: number;
  receivables: number;
  debts: number;
  nisabBasis: NisabBasis;
  yearType: YearType;
  includeJewelry: boolean;
  deductDebts: boolean;
  includeJars: boolean;
}

export type ZakatLineKey =
  | 'cash'
  | 'savings'
  | 'jars'
  | 'gold'
  | 'silver'
  | 'crypto'
  | 'other'
  | 'receivables'
  | 'debts';

export interface ZakatLine {
  key: ZakatLineKey;
  /** Name of the gold or silver item. */
  label?: string;
  weightMg?: number;
  karat?: number;
  fineness?: number;
  amount: number;
  included: boolean;
  /** Why the line is left out. */
  reason?: 'jewelry' | 'jars' | 'debts';
}

export interface ZakatResult {
  lines: ZakatLine[];
  nisab: number;
  assets: number;
  debts: number;
  net: number;
  reachesNisab: boolean;
  due: number;
}

export type ZakatProblem = 'goldPrice' | 'silverPrice';

/** Prices that must be filled in before this input can be calculated. */
export const missingPrices = (i: ZakatInput): ZakatProblem[] => {
  const problems: ZakatProblem[] = [];
  const goldCounts = i.gold.some((g) => i.includeJewelry || !g.jewelry);
  const silverCounts = i.silver.some((s) => i.includeJewelry || !s.jewelry);
  if (!i.goldPrice && (i.nisabBasis === 'gold' || goldCounts)) problems.push('goldPrice');
  if (!i.silverPrice && (i.nisabBasis === 'silver' || silverCounts)) problems.push('silverPrice');
  return problems;
};

export const nisabValue = (i: ZakatInput): number => {
  if (i.nisabBasis === 'gold') {
    const pure = price24k(parseDecimal(i.goldPrice!.price), i.goldPrice!.karat);
    return fracToMinor(mul(frac(NISAB_GOLD_GRAMS), pure), i.exponent);
  }
  return fracToMinor(mul(frac(NISAB_SILVER_GRAMS), parseDecimal(i.silverPrice!)), i.exponent);
};

export const zakatOn = (net: number, yearType: YearType): number =>
  toSafeNumber(roundFrac(mul(frac(net), ZAKAT_RATE[yearType])));

export const calculateZakat = (i: ZakatInput): ZakatResult => {
  if (missingPrices(i).length) throw new Error('Missing prices');
  const lines: ZakatLine[] = [];
  const plain = (key: ZakatLineKey, amount: number) => {
    if (amount !== 0) lines.push({ key, amount, included: true });
  };

  plain('cash', i.cash);
  plain('savings', i.savings);
  if (i.jars !== 0) {
    lines.push({
      key: 'jars',
      amount: i.jars,
      included: i.includeJars,
      ...(i.includeJars ? {} : { reason: 'jars' as const }),
    });
  }
  for (const g of i.gold) {
    const included = i.includeJewelry || !g.jewelry;
    lines.push({
      key: 'gold',
      label: g.name,
      weightMg: g.weightMg,
      karat: g.karat,
      amount: i.goldPrice ? goldValue(g.weightMg, g.karat, i.goldPrice, i.exponent) : 0,
      included,
      ...(included ? {} : { reason: 'jewelry' as const }),
    });
  }
  for (const s of i.silver) {
    const included = i.includeJewelry || !s.jewelry;
    lines.push({
      key: 'silver',
      label: s.name,
      weightMg: s.weightMg,
      fineness: s.fineness,
      amount: i.silverPrice
        ? silverValue(s.weightMg, s.fineness, { price: i.silverPrice, karat: null }, i.exponent)
        : 0,
      included,
      ...(included ? {} : { reason: 'jewelry' as const }),
    });
  }
  plain('crypto', i.crypto);
  plain('other', i.other);
  plain('receivables', i.receivables);

  const assets = lines.reduce((sum, l) => (l.included ? sum + l.amount : sum), 0);
  if (i.debts !== 0) {
    lines.push({
      key: 'debts',
      amount: -i.debts,
      included: i.deductDebts,
      ...(i.deductDebts ? {} : { reason: 'debts' as const }),
    });
  }
  const debts = i.deductDebts ? i.debts : 0;
  const net = assets - debts;
  const nisab = nisabValue(i);
  const reachesNisab = net >= nisab;
  return { lines, nisab, assets, debts, net, reachesNisab, due: reachesNisab ? zakatOn(net, i.yearType) : 0 };
};

export const PRICE_MAX_AGE_DAYS = 7;

export const isPriceStale = (quotedAt: number, now: number): boolean =>
  now - quotedAt > PRICE_MAX_AGE_DAYS * 86_400_000;
