import { desc, eq } from 'drizzle-orm';
import {
  hawlCycles, transactions, zakatCalculations, zakatPayments, type HawlCycle, type Settings,
} from '@/core/db/schema';
import type { AppDb } from '@/core/db/types';
import type { ISODate } from '@/core/dates/dates';
import { listAccounts } from '@/features/accounts/data/accounts';
import { latestQuote, listAssets } from '@/features/assets/data/assets';
import { listDebts } from '@/features/debts/data/debts';
import { getSettings } from '@/features/settings/data/settings';
import { hawlDueDate, type YearType } from '../logic/hijri';
import { calculateZakat, ENGINE_VERSION, missingPrices, type ZakatInput, type ZakatResult } from '../logic/zakat';

export interface ZakatPrefill {
  input: ZakatInput;
  goldQuotedAt: number | null;
  silverQuotedAt: number | null;
  /** Oldest coin price used. */
  cryptoQuotedAt: number | null;
}

/** Fills the calculator from the app's own data. Jar money is taken out of the accounts. */
export const prefillZakat = (db: AppDb, today: ISODate, exponent: number): ZakatPrefill => {
  const s = getSettings(db);
  let cash = 0;
  let savings = 0;
  let jars = 0;
  let debts = 0;
  for (const a of listAccounts(db, today)) {
    jars += a.inJars;
    const own = a.balance - a.inJars;
    if (own < 0) debts -= own;
    else if (a.type === 'savings') savings += own;
    else cash += own;
  }
  const held = listAssets(db, today, exponent).filter((a) => a.zakatable);
  let receivables = 0;
  for (const d of listDebts(db)) {
    if (d.direction === 'owed_to_me' && d.recoverable) receivables += d.remaining;
    if (d.direction === 'i_owe' && (d.dueDate === null || d.dueDate <= today)) debts += d.remaining;
  }
  const gold = latestQuote(db, 'gold', 'gold');
  const silver = latestQuote(db, 'silver', 'silver');
  const coins = held.filter((a) => a.kind === 'crypto');
  const sum = (kind: string) => held.filter((a) => a.kind === kind).reduce((t, a) => t + a.minor, 0);
  return {
    input: {
      exponent, cash, savings, jars, debts, receivables,
      goldPrice: gold ? { price: gold.price, karat: gold.karat ?? 24 } : null,
      silverPrice: silver?.price ?? null,
      gold: held.filter((a) => a.kind === 'gold')
        .map((a) => ({ id: String(a.id), name: a.name, weightMg: a.weightMg!, karat: a.karat!, jewelry: a.purpose === 'jewelry' })),
      silver: held.filter((a) => a.kind === 'silver')
        .map((a) => ({ id: String(a.id), name: a.name, weightMg: a.weightMg!, fineness: a.fineness!, jewelry: a.purpose === 'jewelry' })),
      crypto: sum('crypto'),
      other: sum('other'),
      nisabBasis: s.zakatNisab, yearType: s.zakatYear, includeJewelry: s.zakatJewelry,
      deductDebts: s.zakatDebts, includeJars: s.zakatJars,
    },
    goldQuotedAt: gold?.quotedAt ?? null,
    silverQuotedAt: silver?.quotedAt ?? null,
    cryptoQuotedAt: coins.reduce<number | null>(
      (min, a) => (a.quotedAt === null ? min : min === null ? a.quotedAt : Math.min(min, a.quotedAt)), null),
  };
};

export const openHawl = (db: AppDb): HawlCycle | undefined =>
  db.select().from(hawlCycles).where(eq(hawlCycles.status, 'open')).orderBy(desc(hawlCycles.id)).limit(1).get();

export const startHawl = (
  db: AppDb, startedOn: ISODate, source: HawlCycle['startSource'], settings: Pick<Settings, 'zakatYear' | 'hijriOffset'>,
): number =>
  db.transaction((tx) => {
    const values = {
      startedOn, startSource: source, yearType: settings.zakatYear,
      dueOn: hawlDueDate(startedOn, settings.zakatYear, settings.hijriOffset),
    };
    const open = openHawl(tx);
    if (open) {
      tx.update(hawlCycles).set(values).where(eq(hawlCycles.id, open.id)).run();
      return open.id;
    }
    return tx.insert(hawlCycles).values(values).returning({ id: hawlCycles.id }).get().id;
  });

/** Recalculates the due date after the year type or the day adjustment changes. */
export const refreshHawlDue = (db: AppDb, yearType: YearType, offset: number) => {
  const open = openHawl(db);
  if (!open) return;
  db.update(hawlCycles).set({ yearType, dueOn: hawlDueDate(open.startedOn, yearType, offset) })
    .where(eq(hawlCycles.id, open.id)).run();
};

export const breakHawl = (db: AppDb) => {
  const open = openHawl(db);
  if (open) db.update(hawlCycles).set({ status: 'broken' }).where(eq(hawlCycles.id, open.id)).run();
};

export type HawlSuggestion = 'start' | 'below' | null;

/**
 * 'start' when wealth has reached nisab and no hawl is running, 'below' when wealth fell under it
 * during a hawl. The user always decides, because scholars differ on the second case.
 */
export const suggestHawl = (db: AppDb, today: ISODate, exponent: number): HawlSuggestion => {
  const { input } = prefillZakat(db, today, exponent);
  if (missingPrices(input).length) return null;
  const { reachesNisab } = calculateZakat(input);
  const open = openHawl(db);
  if (!open) return reachesNisab ? 'start' : null;
  return reachesNisab ? null : 'below';
};

export interface ZakatSnapshot {
  input: ZakatInput;
  result: ZakatResult;
  goldQuotedAt: number | null;
  silverQuotedAt: number | null;
  currency: string;
}

export const saveCalculation = (db: AppDb, snapshot: ZakatSnapshot, today: ISODate): number =>
  db.transaction((tx) => {
    const hawl = openHawl(tx);
    const complete = hawl !== undefined && hawl.dueOn <= today;
    const { result } = snapshot;
    const id = tx.insert(zakatCalculations).values({
      hawlId: hawl?.id ?? null, calculatedOn: today, isEstimate: !complete,
      nisabMinor: result.nisab, netMinor: result.net, dueMinor: result.due,
      snapshot: JSON.stringify(snapshot), engineVersion: ENGINE_VERSION,
    }).returning({ id: zakatCalculations.id }).get().id;
    return id;
  });

/** Closes a finished hawl and starts the next one from its due date. */
export const completeHawl = (db: AppDb, hawl: HawlCycle, settings: Pick<Settings, 'zakatYear' | 'hijriOffset'>) =>
  db.transaction((tx) => {
    tx.update(hawlCycles).set({ status: 'completed' }).where(eq(hawlCycles.id, hawl.id)).run();
    startHawl(tx, hawl.dueOn, 'detected', settings);
  });

export const listCalculations = (db: AppDb) => {
  const paid = new Map<number, number>();
  for (const p of db.select().from(zakatPayments).all()) paid.set(p.calculationId, (paid.get(p.calculationId) ?? 0) + p.amountMinor);
  return db.select().from(zakatCalculations).orderBy(desc(zakatCalculations.id)).all()
    .map((c) => ({ ...c, paid: paid.get(c.id) ?? 0 }));
};

export const deleteCalculation = (db: AppDb, id: number) => {
  db.delete(zakatCalculations).where(eq(zakatCalculations.id, id)).run();
};

export const listZakatPayments = (db: AppDb, calculationId: number) =>
  db.select().from(zakatPayments).where(eq(zakatPayments.calculationId, calculationId)).orderBy(desc(zakatPayments.date)).all();

export const addZakatPayment = (
  db: AppDb,
  input: { calculationId: number; amountMinor: number; date: ISODate; note: string; accountId: number | null; categoryId: number | null },
) =>
  db.transaction((tx) => {
    const { accountId, categoryId, ...payment } = input;
    const transactionId = accountId === null ? null
      : tx.insert(transactions).values({
          type: 'expense', amountMinor: input.amountMinor, date: input.date, accountId, categoryId, note: input.note,
        }).returning({ id: transactions.id }).get().id;
    tx.insert(zakatPayments).values({ ...payment, transactionId }).run();
  });

export const deleteZakatPayment = (db: AppDb, id: number) => {
  db.delete(zakatPayments).where(eq(zakatPayments.id, id)).run();
};
