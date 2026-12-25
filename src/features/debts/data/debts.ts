import { asc, desc, eq, inArray, notInArray, and, isNotNull } from 'drizzle-orm';
import { debtPayments, debts, transactions, type Debt } from '@/core/db/schema';
import { RuleError, type AppDb } from '@/core/db/types';
import type { ISODate } from '@/core/dates/dates';
import type { DatedAmount } from '@/features/networth/logic/networth';

export interface DebtWithPaid extends Debt {
  paid: number;
  remaining: number;
}

export const listDebts = (db: AppDb): DebtWithPaid[] => {
  const paid = new Map<number, number>();
  for (const p of db.select().from(debtPayments).all()) paid.set(p.debtId, (paid.get(p.debtId) ?? 0) + p.amountMinor);
  return db.select().from(debts).orderBy(asc(debts.dueDate), asc(debts.id)).all().map((d) => {
    const total = paid.get(d.id) ?? 0;
    return { ...d, paid: total, remaining: d.amountMinor - total };
  });
};

export const debtHistory = (db: AppDb, debtId: number) =>
  db.select().from(debtPayments).where(eq(debtPayments.debtId, debtId)).orderBy(desc(debtPayments.date), desc(debtPayments.id)).all();

/** The transaction that first moved the money, if the debt was linked to an account. */
export const debtOpening = (db: AppDb, debtId: number) => {
  const payments = db.select({ id: debtPayments.transactionId }).from(debtPayments)
    .where(and(eq(debtPayments.debtId, debtId), isNotNull(debtPayments.transactionId))).all().map((p) => p.id!);
  return db.select().from(transactions).where(and(
    eq(transactions.debtId, debtId), payments.length ? notInArray(transactions.id, payments) : undefined,
  )).get();
};

export type DebtInput = Omit<Debt, 'id' | 'createdAt'>;

/** With an account, lending takes money out of it and borrowing adds money to it. */
export const saveDebt = (db: AppDb, input: DebtInput, accountId: number | null, id?: number): number =>
  db.transaction((tx) => {
    let debtId = id;
    if (debtId === undefined) {
      debtId = tx.insert(debts).values(input).returning({ id: debts.id }).get().id;
    } else {
      const paid = debtHistory(tx, debtId).reduce((s, p) => s + p.amountMinor, 0);
      if (input.amountMinor < paid) throw new RuleError('errDebtBelowPaid');
      const opening = debtOpening(tx, debtId);
      if (opening) tx.delete(transactions).where(eq(transactions.id, opening.id)).run();
      tx.update(debts).set(input).where(eq(debts.id, debtId)).run();
    }
    if (accountId !== null) {
      tx.insert(transactions).values({
        type: input.direction === 'owed_to_me' ? 'debt_out' : 'debt_in',
        amountMinor: input.amountMinor, date: input.date, accountId, debtId, note: input.person,
      }).run();
    }
    return debtId;
  });

export const addDebtPayment = (
  db: AppDb,
  input: { debtId: number; amountMinor: number; date: ISODate; accountId: number | null; note?: string },
) =>
  db.transaction((tx) => {
    const debt = listDebts(tx).find((d) => d.id === input.debtId)!;
    if (input.amountMinor > debt.remaining) throw new RuleError('errDebtTooMuch');
    const transactionId = input.accountId === null ? null
      : tx.insert(transactions).values({
          type: debt.direction === 'owed_to_me' ? 'debt_in' : 'debt_out',
          amountMinor: input.amountMinor, date: input.date, accountId: input.accountId, debtId: debt.id, note: debt.person,
        }).returning({ id: transactions.id }).get().id;
    tx.insert(debtPayments).values({
      debtId: debt.id, amountMinor: input.amountMinor, date: input.date, note: input.note?.trim() ?? '', transactionId,
    }).run();
  });

export const deleteDebtPayment = (db: AppDb, id: number) =>
  db.transaction((tx) => {
    const payment = tx.select().from(debtPayments).where(eq(debtPayments.id, id)).get();
    tx.delete(debtPayments).where(eq(debtPayments.id, id)).run();
    if (payment?.transactionId) tx.delete(transactions).where(eq(transactions.id, payment.transactionId)).run();
  });

export const deleteDebt = (db: AppDb, id: number) => {
  db.delete(debts).where(eq(debts.id, id)).run();
};

export const debtEvents = (db: AppDb, direction: Debt['direction']): DatedAmount[] => {
  const rows = db.select().from(debts).where(eq(debts.direction, direction)).all();
  if (!rows.length) return [];
  const payments = db.select().from(debtPayments).where(inArray(debtPayments.debtId, rows.map((r) => r.id))).all();
  return [
    ...rows.map((r) => ({ date: r.date, amount: r.amountMinor })),
    ...payments.map((p) => ({ date: p.date, amount: -p.amountMinor })),
  ];
};
