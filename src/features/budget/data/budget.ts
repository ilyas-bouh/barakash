import { and, asc, desc, eq, gt, gte, isNull, sql } from 'drizzle-orm';
import {
  budgetAlerts, budgetPeriods, categories, envelopeMoves, envelopeSettings, transactions, type BudgetPeriodRow,
} from '@/core/db/schema';
import { RuleError, type AppDb } from '@/core/db/types';
import type { ISODate } from '@/core/dates/dates';
import { nextPeriod, periodContaining, previousPeriod } from '@/core/dates/periods';
import { listAccounts } from '@/features/accounts/data/accounts';
import { getSettings } from '@/features/settings/data/settings';
import { decideAlert, parseThresholds } from '../logic/alerts';
import { computeEnvelopes, leftToAssign, spendingRoom, spentKey, type EnvelopeState } from '../logic/budget';

/** Makes sure stored periods cover `date`, extending in either direction without gaps. */
export const ensurePeriod = (db: AppDb, date: ISODate): BudgetPeriodRow =>
  db.transaction((tx) => {
    const { monthStartDay } = getSettings(tx);
    let last = tx.select().from(budgetPeriods).orderBy(desc(budgetPeriods.start)).limit(1).get();
    if (!last) last = tx.insert(budgetPeriods).values(periodContaining(date, monthStartDay)).returning().get();
    while (last.end < date) {
      last = tx.insert(budgetPeriods).values(nextPeriod(last, monthStartDay)).returning().get();
    }
    let first = tx.select().from(budgetPeriods).orderBy(asc(budgetPeriods.start)).limit(1).get()!;
    while (first.start > date) {
      first = tx.insert(budgetPeriods).values(previousPeriod(first, monthStartDay)).returning().get();
    }
    return tx.select().from(budgetPeriods)
      .where(sql`${budgetPeriods.start} <= ${date} and ${budgetPeriods.end} >= ${date}`).get()!;
  });

export const listPeriods = (db: AppDb) => db.select().from(budgetPeriods).orderBy(asc(budgetPeriods.start)).all();

/**
 * Applies a new start day. Past periods keep their dates. If budgeting has not started yet, the
 * current period is rebuilt so the change is immediate.
 */
export const applyStartDay = (db: AppDb, today: ISODate) =>
  db.transaction((tx) => {
    const touched =
      tx.select({ id: envelopeMoves.id }).from(envelopeMoves).get() ??
      tx.select({ id: budgetAlerts.id }).from(budgetAlerts).get();
    if (!touched) {
      const limits = tx.select().from(envelopeSettings).all();
      if (new Set(limits.map((l) => l.effectiveFrom)).size <= 1) {
        tx.delete(budgetPeriods).run();
        const current = ensurePeriod(tx, today);
        tx.update(envelopeSettings).set({ effectiveFrom: current.start }).run();
        const oldest = tx.select({ d: sql<string | null>`min(${transactions.date})` }).from(transactions).get()?.d;
        if (oldest) ensurePeriod(tx, oldest);
      }
    }
  });

export interface BudgetView {
  period: BudgetPeriodRow;
  isCurrent: boolean;
  envelopes: Map<number, EnvelopeState>;
  history: Map<number, Map<number, EnvelopeState>>;
  periods: BudgetPeriodRow[];
  leftToAssign: number;
}

export const loadBudget = (db: AppDb, today: ISODate, periodId?: number): BudgetView => {
  const current = ensurePeriod(db, today);
  const periods = listPeriods(db);
  const spent = new Map(
    db.select({ c: transactions.categoryId, p: budgetPeriods.id, sum: sql<number>`sum(${transactions.amountMinor})` })
      .from(transactions)
      .innerJoin(budgetPeriods, sql`${transactions.date} between ${budgetPeriods.start} and ${budgetPeriods.end}`)
      .where(and(eq(transactions.type, 'expense'), isNull(transactions.jarId), sql`${transactions.categoryId} is not null`))
      .groupBy(transactions.categoryId, budgetPeriods.id).all()
      .map((r) => [spentKey(r.c!, r.p), r.sum]),
  );
  const history = computeEnvelopes({
    periods,
    categoryIds: db.select({ id: categories.id }).from(categories).where(eq(categories.kind, 'expense')).all().map((c) => c.id),
    settings: db.select().from(envelopeSettings).all(),
    moves: db.select().from(envelopeMoves).all(),
    spent,
  });
  const accounts = listAccounts(db, today).filter((a) => a.inBudget);
  const cash = accounts.reduce((s, a) => s + a.balance, 0);
  const inJars = accounts.reduce((s, a) => s + a.inJars, 0);
  const period = periods.find((p) => p.id === periodId) ?? periods.find((p) => p.id === current.id)!;
  return {
    period,
    isCurrent: period.id === current.id,
    envelopes: history.get(period.id)!,
    history,
    periods: periods.filter((p) => p.start <= current.start),
    leftToAssign: leftToAssign(cash, inJars, history.get(current.id)!.values()),
  };
};

/** Lets alerts fire again when more room means their threshold is no longer crossed. */
const rearmAlerts = (db: AppDb, categoryId: number, today: ISODate) => {
  const { period, envelopes } = loadBudget(db, today);
  const envelope = envelopes.get(categoryId);
  if (!envelope) return;
  const room = spendingRoom(envelope);
  const crossed = room === null ? 0 : envelope.spent > room ? 101
    : room === 0 ? 0 : Number((BigInt(envelope.spent) * 100n) / BigInt(room));
  db.delete(budgetAlerts).where(and(
    eq(budgetAlerts.categoryId, categoryId), eq(budgetAlerts.periodId, period.id), gt(budgetAlerts.threshold, crossed),
  )).run();
};

export const saveEnvelope = (
  db: AppDb, categoryId: number, limitMinor: number | null, rollover: boolean, today: ISODate,
) =>
  db.transaction((tx) => {
    const { start } = ensurePeriod(tx, today);
    tx.delete(envelopeSettings)
      .where(and(eq(envelopeSettings.categoryId, categoryId), gte(envelopeSettings.effectiveFrom, start))).run();
    tx.insert(envelopeSettings).values({ categoryId, effectiveFrom: start, limitMinor, rollover }).run();
    rearmAlerts(tx, categoryId, today);
  });

/** Moves money in the current period. A null side is "left to assign". */
export const moveMoney = (
  db: AppDb, from: number | null, to: number | null, amountMinor: number, today: ISODate,
) =>
  db.transaction((tx) => {
    const budget = loadBudget(tx, today);
    if (from !== null && (budget.envelopes.get(from)?.available ?? 0) < amountMinor) {
      throw new RuleError('errEnvelopeTooMuch');
    }
    tx.insert(envelopeMoves)
      .values({ periodId: budget.period.id, fromCategoryId: from, toCategoryId: to, amountMinor }).run();
    for (const id of [from, to]) if (id !== null) rearmAlerts(tx, id, today);
  });

export interface BudgetAlert {
  categoryId: number;
  threshold: number;
  spent: number;
  room: number;
}

/** Finds newly crossed thresholds and records them, so each is sent once per period. */
export const collectAlerts = (db: AppDb, today: ISODate, now: number): BudgetAlert[] => {
  const settings = getSettings(db);
  if (!settings.alertsEnabled) return [];
  const thresholds = parseThresholds(settings.alertThresholds) ?? [90, 100];
  return db.transaction((tx) => {
    const { period, envelopes } = loadBudget(tx, today);
    const sent = tx.select().from(budgetAlerts).where(eq(budgetAlerts.periodId, period.id)).all();
    const alerts: BudgetAlert[] = [];
    for (const e of envelopes.values()) {
      const already = sent.filter((s) => s.categoryId === e.categoryId).map((s) => s.threshold);
      const { notify, record } = decideAlert(e, thresholds, already);
      for (const threshold of record) {
        tx.insert(budgetAlerts)
          .values({ categoryId: e.categoryId, periodId: period.id, threshold, sentAt: now }).onConflictDoNothing().run();
      }
      if (notify !== null) {
        alerts.push({ categoryId: e.categoryId, threshold: notify, spent: e.spent, room: spendingRoom(e)! });
      }
    }
    return alerts;
  });
};
