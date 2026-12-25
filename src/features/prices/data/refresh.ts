import type { AppDb } from '@/core/db/types';
import { addQuote } from '@/features/assets/data/assets';
import { readCoin, readMetal, readRate } from '../logic/parse';

/**
 * The only network code in the app. It runs when "Refresh prices" is tapped or a gold, silver or
 * crypto form is opened, and sends nothing but coin names and currency codes.
 */
const getJson = async (url: string): Promise<unknown> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
};

export interface FetchedPrices {
  gold: string | null;
  silver: string | null;
  coins: Map<string, string>;
  /** Names of prices that could not be updated. */
  failed: string[];
}

export const fetchPrices = async (currency: string, coinIds: string[]): Promise<FetchedPrices> => {
  const orNull = (p: Promise<unknown>) => p.catch(() => null);
  const ids = coinIds.map(encodeURIComponent).join(',');
  const [gold, silver, rates, coins] = await Promise.all([
    orNull(getJson('https://api.gold-api.com/price/XAU')),
    orNull(getJson('https://api.gold-api.com/price/XAG')),
    currency === 'USD' ? null : orNull(getJson('https://open.er-api.com/v6/latest/USD')),
    coinIds.length ? orNull(getJson(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd,${currency.toLowerCase()}`)) : null,
  ]);
  const rate = readRate(rates, currency);
  const result: FetchedPrices = {
    gold: rate ? readMetal(gold, rate) : null, silver: rate ? readMetal(silver, rate) : null, coins: new Map(), failed: [],
  };
  if (!result.gold) result.failed.push('gold');
  if (!result.silver) result.failed.push('silver');
  for (const id of coinIds) {
    const price = readCoin(coins, id, currency, rate);
    if (price) result.coins.set(id, price);
    else result.failed.push(id);
  }
  return result;
};

export const storePrices = (db: AppDb, prices: FetchedPrices, quotedAt: number) =>
  db.transaction((tx) => {
    const base = { source: 'online' as const, quotedAt };
    if (prices.gold) addQuote(tx, { ...base, kind: 'gold', assetKey: 'gold', price: prices.gold, karat: 24 });
    if (prices.silver) addQuote(tx, { ...base, kind: 'silver', assetKey: 'silver', price: prices.silver, karat: null });
    for (const [id, price] of prices.coins) addQuote(tx, { ...base, kind: 'crypto', assetKey: id, price, karat: null });
  });
