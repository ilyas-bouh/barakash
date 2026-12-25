import { and, desc, eq, gte, inArray, isNull, like, lte, or, sql, type SQL } from 'drizzle-orm';
import { accounts, categories, jarEntries, jars, settings, transactions, type Transaction } from '@/core/db/schema';
import { RuleError, type AppDb } from '@/core/db/types';
import type { ISODate } from '@/core/dates/dates';
import { jarSaved } from '@/features/jars/data/jars';

export interface TransactionFilter {
  from?: ISODate;
  to?: ISODate;
  accountId?: number;
  /** null finds transactions without a category. */
  categoryId?: number | null;
  types?: Transaction['type'][];
  jarId?: number;
  search?: string;
  /** Categories whose translated name matches the search. */
  searchCategoryIds?: number[];
}

export interface TransactionRow extends Transaction {
  accountName: string;
  toAccountName: string | null;
  categoryName: string | null;
  categoryBuiltIn: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
  jarName: string | null;
}

const escapeLike = (text: string) => text.replace(/[\\%_]/g, (c) => `\\${c}`);

const conditions = (f: TransactionFilter): SQL | undefined => {
  const list: (SQL | undefined)[] = [];
  if (f.from) list.push(gte(transactions.date, f.from));
  if (f.to) list.push(lte(transactions.date, f.to));
  if (f.accountId) list.push(or(eq(transactions.accountId, f.accountId), eq(transactions.toAccountId, f.accountId)));
  if (f.categoryId === null) list.push(isNull(transactions.categoryId));
  else if (f.categoryId !== undefined) list.push(eq(transactions.categoryId, f.categoryId));
  if (f.types?.length) list.push(inArray(transactions.type, f.types));
  if (f.jarId) list.push(eq(transactions.jarId, f.jarId));
  const search = f.search?.trim();
  if (search) {
    const pattern = `%${escapeLike(search)}%`;
    list.push(or(
      sql`${transactions.note} like ${pattern} escape '\\'`,
      sql`${accounts.name} like ${pattern} escape '\\'`,
      and(isNull(categories.builtIn), like(categories.name, pattern)),
      f.searchCategoryIds?.length ? inArray(transactions.categoryId, f.searchCategoryIds) : undefined,
    ));
  }
  return and(...list);
};

export const listTransactions = (db: AppDb, filter: TransactionFilter = {}, limit = 10_000): TransactionRow[] =>
  db.select({
    t: transactions,
    accountName: accounts.name,
    toAccountName: sql<string | null>`(select name from accounts a2 where a2.id = ${transactions.toAccountId})`,
    categoryName: categories.name,
    categoryBuiltIn: categories.builtIn,
    categoryIcon: categories.icon,
    categoryColor: categories.color,
    jarName: jars.name,
  })
    .from(transactions)
    .innerJoin(accounts, eq(accounts.id, transactions.accountId))
    .leftJoin(categories, eq(categories.id, transactions.categoryId))
    .leftJoin(jars, eq(jars.id, transactions.jarId))
    .where(conditions(filter))
    .orderBy(desc(transactions.date), desc(transactions.id))
    .limit(limit)
    .all()
    .map(({ t, ...rest }) => ({ ...t, ...rest }));

export const getTransaction = (db: AppDb, id: number) =>
  db.select().from(transactions).where(eq(transactions.id, id)).get();

export interface TransactionInput {
  type: 'income' | 'expense' | 'transfer';
  amountMinor: number;
  date: ISODate;
  accountId: number;
  toAccountId?: number | null;
  categoryId?: number | null;
  jarId?: number | null;
  note?: string;
}

export const saveTransaction = (db: AppDb, input: TransactionInput, id?: number): number =>
  db.transaction((tx) => {
    const jarId = input.type === 'expense' ? (input.jarId ?? null) : null;
    const values = {
      type: input.type,
      amountMinor: input.amountMinor,
      date: input.date,
      accountId: input.accountId,
      toAccountId: input.type === 'transfer' ? (input.toAccountId ?? null) : null,
      categoryId: input.type === 'transfer' ? null : (input.categoryId ?? null),
      jarId,
      note: input.note?.trim() ?? '',
    };
    let savedId = id;
    if (savedId === undefined) {
      savedId = tx.insert(transactions).values(values).returning({ id: transactions.id }).get().id;
    } else {
      tx.update(transactions).set(values).where(eq(transactions.id, savedId)).run();
      tx.delete(jarEntries).where(eq(jarEntries.transactionId, savedId)).run();
    }
    if (jarId !== null) {
      if (jarSaved(tx, jarId, input.accountId) < input.amountMinor) throw new RuleError('errJarTooMuch');
      tx.insert(jarEntries).values({
        jarId, accountId: input.accountId, type: 'withdrawal', amountMinor: input.amountMinor,
        date: input.date, note: values.note, transactionId: savedId,
      }).run();
    }
    tx.update(settings).set({ lastAccountId: input.accountId }).run();
    return savedId;
  });

export const deleteTransaction = (db: AppDb, id: number) => {
  db.delete(transactions).where(eq(transactions.id, id)).run();
};

export interface CategoryTotal {
  categoryId: number | null;
  total: number;
}

export const totalsByCategory = (db: AppDb, type: 'income' | 'expense', from: ISODate, to: ISODate): CategoryTotal[] =>
  db.select({ categoryId: transactions.categoryId, total: sql<number>`sum(${transactions.amountMinor})` })
    .from(transactions)
    .where(and(eq(transactions.type, type), gte(transactions.date, from), lte(transactions.date, to)))
    .groupBy(transactions.categoryId)
    .orderBy(desc(sql`sum(${transactions.amountMinor})`))
    .all();

export const totalOf = (db: AppDb, type: 'income' | 'expense', from: ISODate, to: ISODate): number =>
  db.select({ total: sql<number>`coalesce(sum(${transactions.amountMinor}), 0)` })
    .from(transactions)
    .where(and(eq(transactions.type, type), gte(transactions.date, from), lte(transactions.date, to)))
    .get()!.total;

export const firstActivityDate = (db: AppDb): ISODate | null =>
  db.select({ date: sql<string | null>`min(d)` })
    .from(sql`(select min(date) d from transactions union all select min(opening_date) d from accounts)`)
    .get()?.date ?? null;

/** Categories used most in the last 90 days come first in quick add. */
export const categoryUsage = (db: AppDb, since: ISODate): Map<number, number> =>
  new Map(
    db.select({ id: transactions.categoryId, uses: sql<number>`count(*)` })
      .from(transactions).where(gte(transactions.date, since)).groupBy(transactions.categoryId).all()
      .flatMap((r) => (r.id === null ? [] : [[r.id, r.uses] as const])),
  );
