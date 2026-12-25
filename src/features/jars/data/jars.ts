import { and, desc, eq, sql } from 'drizzle-orm';
import { jarEntries, jars, transactions, type Jar } from '@/core/db/schema';
import { RuleError, type AppDb } from '@/core/db/types';
import type { ISODate } from '@/core/dates/dates';

const net = sql<number>`coalesce(sum(case when ${jarEntries.type} = 'deposit' then ${jarEntries.amountMinor} else -${jarEntries.amountMinor} end), 0)`;

/** Money saved in a jar, optionally only the part held in one account. */
export const jarSaved = (db: AppDb, jarId: number, accountId?: number): number =>
  db.select({ sum: net }).from(jarEntries)
    .where(and(eq(jarEntries.jarId, jarId), accountId === undefined ? undefined : eq(jarEntries.accountId, accountId)))
    .get()!.sum;

export interface JarWithSaved extends Jar {
  saved: number;
}

export const listJars = (db: AppDb, includeArchived = false): JarWithSaved[] => {
  const sums = new Map(
    db.select({ id: jarEntries.jarId, sum: net }).from(jarEntries).groupBy(jarEntries.jarId).all().map((r) => [r.id, r.sum]),
  );
  return db.select().from(jars).where(includeArchived ? undefined : eq(jars.archived, false)).orderBy(jars.id).all()
    .map((j) => ({ ...j, saved: sums.get(j.id) ?? 0 }));
};

export const jarByAccount = (db: AppDb, jarId: number) =>
  db.select({ accountId: jarEntries.accountId, saved: net }).from(jarEntries)
    .where(eq(jarEntries.jarId, jarId)).groupBy(jarEntries.accountId).all().filter((r) => r.saved !== 0);

export const jarHistory = (db: AppDb, jarId: number) =>
  db.select().from(jarEntries).where(eq(jarEntries.jarId, jarId)).orderBy(desc(jarEntries.date), desc(jarEntries.id)).all();

export type JarInput = Pick<Jar, 'name' | 'icon' | 'color' | 'targetMinor' | 'deadline' | 'reminderDay'>;

export const saveJar = (db: AppDb, input: JarInput, id?: number): number => {
  if (id === undefined) return db.insert(jars).values(input).returning({ id: jars.id }).get().id;
  db.update(jars).set(input).where(eq(jars.id, id)).run();
  return id;
};

export interface JarEntryInput {
  jarId: number;
  accountId: number;
  type: 'deposit' | 'withdrawal';
  amountMinor: number;
  date: ISODate;
  note?: string;
}

export const addJarEntry = (db: AppDb, input: JarEntryInput) =>
  db.transaction((tx) => {
    if (input.type === 'withdrawal' && jarSaved(tx, input.jarId, input.accountId) < input.amountMinor) {
      throw new RuleError('errJarTooMuch');
    }
    tx.insert(jarEntries).values({ ...input, note: input.note?.trim() ?? '' }).run();
  });

export const deleteJarEntry = (db: AppDb, id: number) =>
  db.transaction((tx) => {
    const entry = tx.select().from(jarEntries).where(eq(jarEntries.id, id)).get();
    if (!entry) return;
    tx.delete(jarEntries).where(eq(jarEntries.id, id)).run();
    if (jarSaved(tx, entry.jarId, entry.accountId) < 0) throw new RuleError('errJarTooMuch');
  });

/** Releases the money back to its accounts and hides the jar. History is kept. */
export const closeJar = (db: AppDb, id: number, date: ISODate) =>
  db.transaction((tx) => {
    for (const { accountId, saved } of jarByAccount(tx, id)) {
      tx.insert(jarEntries).values({
        jarId: id, accountId, type: saved > 0 ? 'withdrawal' : 'deposit', amountMinor: Math.abs(saved), date,
      }).run();
    }
    tx.update(jars).set({ archived: true }).where(eq(jars.id, id)).run();
  });

export const deleteJar = (db: AppDb, id: number) => {
  if (db.select({ id: transactions.id }).from(transactions).where(eq(transactions.jarId, id)).get()) {
    throw new RuleError('errJarInUse');
  }
  db.delete(jars).where(eq(jars.id, id)).run();
};
