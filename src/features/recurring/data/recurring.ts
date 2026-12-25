import { and, asc, eq, isNotNull, lte } from 'drizzle-orm';
import { recurringRules, transactions, type RecurringRule } from '@/core/db/schema';
import type { AppDb } from '@/core/db/types';
import { addDays, type ISODate } from '@/core/dates/dates';
import { nextAfter, nextOnOrAfter, type Schedule } from '../logic/recurring';

export const scheduleOf = (r: Pick<RecurringRule, 'frequency' | 'every' | 'anchorDate' | 'endDate'>): Schedule => ({
  frequency: r.frequency, every: r.every, anchorDate: r.anchorDate, endDate: r.endDate,
});

export const listRules = (db: AppDb, kind?: RecurringRule['kind']): RecurringRule[] =>
  db.select().from(recurringRules).where(kind ? eq(recurringRules.kind, kind) : undefined)
    .orderBy(asc(recurringRules.nextDate), asc(recurringRules.id)).all();

export type RuleInput = Omit<RecurringRule, 'id' | 'nextDate' | 'active'>;

export const saveRule = (db: AppDb, input: RuleInput, id?: number): number =>
  db.transaction((tx) => {
    const schedule = scheduleOf(input);
    if (id === undefined) {
      const nextDate = nextOnOrAfter(schedule, input.anchorDate);
      return tx.insert(recurringRules).values({ ...input, nextDate }).returning({ id: recurringRules.id }).get().id;
    }
    // Continue after the last recorded date, so editing never repeats an old charge.
    const last = tx.select({ date: transactions.occurrenceDate }).from(transactions)
      .where(and(eq(transactions.ruleId, id), isNotNull(transactions.occurrenceDate))).all()
      .map((r) => r.date!).sort().at(-1);
    const from = last && last >= input.anchorDate ? addDays(last, 1) : input.anchorDate;
    tx.update(recurringRules).set({ ...input, nextDate: nextOnOrAfter(schedule, from) }).where(eq(recurringRules.id, id)).run();
    return id;
  });

/** Pausing keeps the rule. Resuming skips the dates missed while it was paused. */
export const setRuleActive = (db: AppDb, rule: RecurringRule, active: boolean, today: ISODate) => {
  const nextDate = active && rule.nextDate !== null && rule.nextDate < today
    ? nextOnOrAfter(scheduleOf(rule), today) : rule.nextDate;
  db.update(recurringRules).set({ active, nextDate }).where(eq(recurringRules.id, rule.id)).run();
};

export const deleteRule = (db: AppDb, id: number) => {
  db.delete(recurringRules).where(eq(recurringRules.id, id)).run();
};

/** Records or skips the next date of a rule. */
export const resolveNext = (db: AppDb, ruleId: number, action: 'post' | 'skip') =>
  db.transaction((tx) => {
    const rule = tx.select().from(recurringRules).where(eq(recurringRules.id, ruleId)).get();
    if (!rule?.nextDate) return;
    if (action === 'post') {
      tx.insert(transactions).values({
        type: rule.type, amountMinor: rule.amountMinor, date: rule.nextDate, accountId: rule.accountId,
        categoryId: rule.categoryId, ruleId: rule.id, occurrenceDate: rule.nextDate, note: rule.note || rule.name,
      }).onConflictDoNothing().run();
    }
    tx.update(recurringRules).set({ nextDate: nextAfter(scheduleOf(rule), rule.nextDate) })
      .where(eq(recurringRules.id, ruleId)).run();
  });

const due = (db: AppDb, today: ISODate, autoPost: boolean) =>
  db.select().from(recurringRules).where(and(
    eq(recurringRules.active, true), eq(recurringRules.autoPost, autoPost), lte(recurringRules.nextDate, today),
  )).all();

/** Records every automatic charge that came due since the app was last open. */
export const postDueRules = (db: AppDb, today: ISODate): number =>
  db.transaction((tx) => {
    let posted = 0;
    for (let rules = due(tx, today, true); rules.length; rules = due(tx, today, true)) {
      for (const rule of rules) {
        resolveNext(tx, rule.id, 'post');
        posted += 1;
      }
    }
    return posted;
  });

export const rulesToConfirm = (db: AppDb, today: ISODate) => due(db, today, false);
