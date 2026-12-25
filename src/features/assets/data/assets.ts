import { and, asc, desc, eq } from 'drizzle-orm';
import { assets, priceQuotes, transactions, type Asset, type PriceQuote } from '@/core/db/schema';
import type { AppDb } from '@/core/db/types';
import { toISODate, type ISODate } from '@/core/dates/dates';
import { assetValueOn, quoteKey, type AssetValue, type QuoteInput } from '@/features/networth/logic/networth';

export const loadQuotes = (db: AppDb): QuoteInput[] =>
  db.select().from(priceQuotes).orderBy(asc(priceQuotes.quotedAt)).all()
    .map((q) => ({ ...q, date: toISODate(new Date(q.quotedAt)) }));

export const latestQuote = (db: AppDb, kind: PriceQuote['kind'], key: string): PriceQuote | undefined =>
  db.select().from(priceQuotes).where(and(eq(priceQuotes.kind, kind), eq(priceQuotes.assetKey, key)))
    .orderBy(desc(priceQuotes.quotedAt), desc(priceQuotes.id)).limit(1).get();

export const quoteHistory = (db: AppDb, kind: PriceQuote['kind'], key: string, limit = 60) =>
  db.select().from(priceQuotes).where(and(eq(priceQuotes.kind, kind), eq(priceQuotes.assetKey, key)))
    .orderBy(desc(priceQuotes.quotedAt), desc(priceQuotes.id)).limit(limit).all();

export const addQuote = (db: AppDb, quote: Omit<PriceQuote, 'id'>) => {
  db.insert(priceQuotes).values(quote).run();
};

export const deleteQuote = (db: AppDb, id: number) => {
  db.delete(priceQuotes).where(eq(priceQuotes.id, id)).run();
};

export interface ValuedAsset extends Asset, AssetValue {
  gain: number | null;
}

export const listAssets = (db: AppDb, today: ISODate, exponent: number, includeSold = false): ValuedAsset[] => {
  const quotes = loadQuotes(db);
  return db.select().from(assets).orderBy(asc(assets.kind), asc(assets.id)).all()
    .filter((a) => includeSold || a.disposedDate === null)
    .map((a) => {
      const value = a.disposedDate !== null && a.disposedMinor !== null
        ? { minor: a.disposedMinor, source: 'quote' as const, quotedAt: null }
        : assetValueOn(a, quotes, today, exponent);
      return { ...a, ...value, gain: a.purchaseMinor === null || value.source !== 'quote' ? null : value.minor - a.purchaseMinor };
    });
};

export type AssetInput = Omit<Asset, 'id' | 'createdAt' | 'disposedDate' | 'disposedMinor'>;

export const assetPurchase = (db: AppDb, assetId: number) =>
  db.select().from(transactions).where(and(eq(transactions.assetId, assetId), eq(transactions.type, 'asset_buy'))).get();

/** With an account, the purchase price leaves it as an asset purchase, not as spending. */
export const saveAsset = (db: AppDb, input: AssetInput, accountId: number | null, id?: number): number =>
  db.transaction((tx) => {
    let assetId = id;
    if (assetId === undefined) {
      assetId = tx.insert(assets).values(input).returning({ id: assets.id }).get().id;
    } else {
      tx.update(assets).set(input).where(eq(assets.id, assetId)).run();
      const purchase = assetPurchase(tx, assetId);
      if (purchase) tx.delete(transactions).where(eq(transactions.id, purchase.id)).run();
    }
    if (accountId !== null && input.purchaseMinor) {
      tx.insert(transactions).values({
        type: 'asset_buy', amountMinor: input.purchaseMinor, date: input.purchaseDate, accountId, assetId, note: input.name,
      }).run();
    }
    return assetId;
  });

export const sellAsset = (db: AppDb, asset: Asset, amountMinor: number, date: ISODate, accountId: number | null) =>
  db.transaction((tx) => {
    tx.update(assets).set({ disposedDate: date, disposedMinor: amountMinor }).where(eq(assets.id, asset.id)).run();
    if (accountId !== null && amountMinor > 0) {
      tx.insert(transactions).values({
        type: 'asset_sell', amountMinor, date, accountId, assetId: asset.id, note: asset.name,
      }).run();
    }
  });

export const deleteAsset = (db: AppDb, asset: Asset) =>
  db.transaction((tx) => {
    tx.delete(assets).where(eq(assets.id, asset.id)).run();
    if (asset.kind === 'other') {
      tx.delete(priceQuotes).where(and(eq(priceQuotes.kind, 'other'), eq(priceQuotes.assetKey, quoteKey(asset)))).run();
    }
  });
