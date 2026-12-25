import { addDays, type ISODate } from '@/core/dates/dates';
import type { DebtWithPaid } from '@/features/debts/data/debts';
import type { JarWithSaved } from '@/features/jars/data/jars';
import type { HawlCycle, RecurringRule } from '@/core/db/schema';
import { nextOnOrAfter, occurrencesBetween, type Schedule } from '@/features/recurring/logic/recurring';

export type Reminder =
  | { kind: 'jar'; date: ISODate; name: string; id: number }
  | { kind: 'debt'; date: ISODate; name: string; id: number; direction: 'owed_to_me' | 'i_owe'; amount: number; due: ISODate }
  | { kind: 'charge'; date: ISODate; name: string; id: number; amount: number; due: ISODate }
  | { kind: 'zakat'; date: ISODate; due: ISODate };

/** Android and iOS both limit how many notifications can wait at once. */
const MAX_REMINDERS = 50;

export const buildReminders = (
  data: { jars: JarWithSaved[]; debts: DebtWithPaid[]; rules: RecurringRule[]; hawl?: HawlCycle },
  /** First day that can still receive a reminder. */
  from: ISODate,
): Reminder[] => {
  const horizon = addDays(from, 120);
  const list: Reminder[] = [];

  for (const jar of data.jars) {
    if (jar.reminderDay === null || jar.saved >= jar.targetMinor) continue;
    const anchorDate = `2024-01-${String(jar.reminderDay).padStart(2, '0')}`;
    const monthly: Schedule = { frequency: 'monthly', every: 1, anchorDate, endDate: null };
    for (const date of occurrencesBetween(monthly, from, horizon)) list.push({ kind: 'jar', date, name: jar.name, id: jar.id });
  }

  for (const d of data.debts) {
    if (!d.remind || !d.dueDate || d.remaining <= 0) continue;
    for (const date of [addDays(d.dueDate, -3), d.dueDate]) {
      list.push({ kind: 'debt', date, name: d.person, id: d.id, direction: d.direction, amount: d.remaining, due: d.dueDate });
    }
  }

  for (const r of data.rules) {
    if (!r.active || r.remindDays === null || !r.nextDate) continue;
    const schedule: Schedule = { frequency: r.frequency, every: r.every, anchorDate: r.anchorDate, endDate: r.endDate };
    const start = nextOnOrAfter(schedule, r.nextDate);
    if (!start) continue;
    for (const due of occurrencesBetween(schedule, start, horizon)) {
      list.push({ kind: 'charge', date: addDays(due, -r.remindDays), name: r.name, id: r.id, amount: r.amountMinor, due });
    }
  }

  if (data.hawl) {
    for (const date of [addDays(data.hawl.dueOn, -7), data.hawl.dueOn]) list.push({ kind: 'zakat', date, due: data.hawl.dueOn });
  }

  return list
    .filter((r) => r.date >= from && r.date <= addDays(from, 366))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .slice(0, MAX_REMINDERS);
};
