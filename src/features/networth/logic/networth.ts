import type { ISODate } from '@/core/dates/dates';
import { cryptoValue, goldValue, silverValue } from '@/features/assets/logic/metals';

export type AssetKind = 'gold' | 'silver' | 'crypto' | 'other';

export interface AssetInput {
  id: number;
  kind: AssetKind;
  weightMg: number | null;
  karat: number | null;
  fineness: number | null;
  coinId: string | null;
  quantity: string | null;
  purchaseMinor: number | null;
  purchaseDate: ISODate;
  disposedDate: ISODate | null;
}

export interface QuoteInput {
  kind: AssetKind;
  assetKey: string;
  price: string;
  karat: number | null;
  /** Local date of the quote. */
  date: ISODate;
  quotedAt: number;
}

/** Quotes are shared per metal and per coin. Other assets carry their own. */
export const quoteKey = (a: Pick<AssetInput, 'id' | 'kind' | 'coinId'>): string =>
  a.kind === 'crypto' ? (a.coinId ?? '') : a.kind === 'other' ? String(a.id) : a.kind;

export const valueWithQuote = (a: AssetInput, q: QuoteInput, exponent: number): number => {
  switch (a.kind) {
    case 'gold':
      return goldValue(a.weightMg ?? 0, a.karat ?? 24, q, exponent);
    case 'silver':
      return silverValue(a.weightMg ?? 0, a.fineness ?? 9999, q, exponent);
    case 'crypto':
      return cryptoValue(a.quantity ?? '0', q.price, exponent);
    case 'other':
      return cryptoValue('1', q.price, exponent);
  }
};

export type ValueSource = 'quote' | 'purchase' | 'unknown';

export interface AssetValue {
  minor: number;
  source: ValueSource;
  quotedAt: number | null;
}

/** Value on a date: the latest price known then, else the purchase price. */
export const assetValueOn = (
  a: AssetInput,
  quotes: QuoteInput[],
  date: ISODate,
  exponent: number,
): AssetValue => {
  const key = quoteKey(a);
  let best: QuoteInput | undefined;
  for (const q of quotes) {
    if (q.kind !== a.kind || q.assetKey !== key || q.date > date) continue;
    if (!best || q.quotedAt >= best.quotedAt) best = q;
  }
  if (best) return { minor: valueWithQuote(a, best, exponent), source: 'quote', quotedAt: best.quotedAt };
  if (a.purchaseMinor !== null) return { minor: a.purchaseMinor, source: 'purchase', quotedAt: null };
  return { minor: 0, source: 'unknown', quotedAt: null };
};

export const isHeldOn = (a: AssetInput, date: ISODate) =>
  a.purchaseDate <= date && (a.disposedDate === null || a.disposedDate > date);

export interface DatedAmount {
  date: ISODate;
  amount: number;
}

export interface NetWorthPoint {
  date: ISODate;
  cash: number;
  gold: number;
  silver: number;
  crypto: number;
  other: number;
  owedToMe: number;
  iOwe: number;
  total: number;
}

export interface NetWorthInput {
  /** Signed changes to account balances, opening balances included. */
  cash: DatedAmount[];
  owedToMe: DatedAmount[];
  iOwe: DatedAmount[];
  assets: AssetInput[];
  quotes: QuoteInput[];
  exponent: number;
}

const sumUntil = (rows: DatedAmount[], date: ISODate) =>
  rows.reduce((sum, r) => (r.date <= date ? sum + r.amount : sum), 0);

/** Net worth on a date. Jars are not an input: their money is already in the accounts. */
export const netWorthOn = (input: NetWorthInput, date: ISODate): NetWorthPoint => {
  const point: NetWorthPoint = {
    date,
    cash: sumUntil(input.cash, date),
    gold: 0,
    silver: 0,
    crypto: 0,
    other: 0,
    owedToMe: sumUntil(input.owedToMe, date),
    iOwe: sumUntil(input.iOwe, date),
    total: 0,
  };
  for (const a of input.assets) {
    if (isHeldOn(a, date)) point[a.kind] += assetValueOn(a, input.quotes, date, input.exponent).minor;
  }
  point.total =
    point.cash + point.gold + point.silver + point.crypto + point.other + point.owedToMe - point.iOwe;
  return point;
};

export const savingsRate = (income: number, expenses: number): number | null =>
  income <= 0 ? null : Math.trunc(((income - expenses) / income) * 100);
