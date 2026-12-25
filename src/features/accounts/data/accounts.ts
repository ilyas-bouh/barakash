import { and, eq, lte, or, sql } from 'drizzle-orm';
import { accounts, jarEntries, recurringRules, transactions, type Account } from '@/core/db/schema';
import { RuleError, type AppDb } from '@/core/db/types';
import type { ISODate } from '@/core/dates/dates';
import type { DatedAmount } from '@/features/networth/logic/networth';

export interface AccountWithBalance extends Account {
  balance: number;
  /** Part of the balance earmarked for jars. */
  inJars: number;
}

const signed = sql<number>`case when ${transactions.type} in ('income','asset_sell','debt_in') then ${transactions.amountMinor} else -${transactions.amountMinor} end`;

export const listAccounts = (db: AppDb, asOf: ISODate): AccountWithBalance[] => {
  const totals = new Map<number, number>();
  const add = (id: number, by: number) => totals.set(id, (totals.get(id) ?? 0) + by);
  const until = lte(transactions.date, asOf);
  db.select({ id: transactions.accountId, sum: sql<number>`sum(${signed})` })
    .from(transactions).where(until).groupBy(transactions.accountId).all()
    .forEach((r) => add(r.id, r.sum));
  db.select({ id: transactions.toAccountId, sum: sql<number>`sum(${transactions.amountMinor})` })
    .from(transactions).where(and(until, eq(transactions.type, 'transfer'))).groupBy(transactions.toAccountId).all()
    .forEach((r) => r.id !== null && add(r.id, r.sum));
  const held = new Map(
    db.select({
      id: jarEntries.accountId,
      sum: sql<number>`sum(case when ${jarEntries.type} = 'deposit' then ${jarEntries.amountMinor} else -${jarEntries.amountMinor} end)`,
    }).from(jarEntries).where(lte(jarEntries.date, asOf)).groupBy(jarEntries.accountId).all().map((r) => [r.id, r.sum]),
  );
  return db.select().from(accounts).orderBy(accounts.archived, accounts.id).all().map((a) => ({
    ...a,
    balance: a.openingMinor + (totals.get(a.id) ?? 0),
    inJars: held.get(a.id) ?? 0,
  }));
};

/** Signed balance changes by date, for the net worth trend. */
export const cashEvents = (db: AppDb): DatedAmount[] => [
  ...db.select({ date: accounts.openingDate, amount: accounts.openingMinor }).from(accounts).all(),
  // Transfers move money between own accounts, so they never change the total.
  ...db.select({ date: transactions.date, amount: sql<number>`sum(${signed})` })
    .from(transactions).where(sql`${transactions.type} <> 'transfer'`).groupBy(transactions.date).all(),
];

export type AccountInput = Pick<Account, 'name' | 'type' | 'icon' | 'color' | 'openingMinor' | 'openingDate' | 'inBudget'>;

export const saveAccount = (db: AppDb, input: AccountInput, id?: number): number => {
  if (id === undefined) return db.insert(accounts).values(input).returning({ id: accounts.id }).get().id;
  db.update(accounts).set(input).where(eq(accounts.id, id)).run();
  return id;
};

export const setAccountArchived = (db: AppDb, id: number, archived: boolean) => {
  db.update(accounts).set({ archived }).where(eq(accounts.id, id)).run();
};

export const deleteAccount = (db: AppDb, id: number) => {
  const used =
    db.select({ id: transactions.id }).from(transactions).where(or(eq(transactions.accountId, id), eq(transactions.toAccountId, id))).get() ??
    db.select({ id: jarEntries.id }).from(jarEntries).where(eq(jarEntries.accountId, id)).get() ??
    db.select({ id: recurringRules.id }).from(recurringRules).where(eq(recurringRules.accountId, id)).get();
  if (used) throw new RuleError('errAccountInUse');
  db.delete(accounts).where(eq(accounts.id, id)).run();
};
