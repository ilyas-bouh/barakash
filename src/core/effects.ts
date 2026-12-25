import { eq } from 'drizzle-orm';
import { collectAlerts } from '@/features/budget/data/budget';
import { OVER } from '@/features/budget/logic/alerts';
import { listDebts } from '@/features/debts/data/debts';
import { listJars } from '@/features/jars/data/jars';
import { listRules } from '@/features/recurring/data/recurring';
import { getSettings } from '@/features/settings/data/settings';
import { openHawl } from '@/features/zakat/data/zakat';
import { addDays, toLocalDate, today } from './dates/dates';
import { db } from './db/client';
import { categories } from './db/schema';
import { formatDate } from './i18n/format';
import { isStringKey, translate, type StringKey, type Vars } from './i18n/translate';
import { currencyByCode, formatMoney, percentOf } from './money/money';
import { askPermission, notificationsAllowed, replaceReminders, sendNow, type PlannedNotification } from './notifications/notify';
import { buildReminders, type Reminder } from './notifications/reminders';
import { showToast } from './store';

const REMINDER_HOUR = 9;

const text = () => {
  const settings = getSettings(db);
  const currency = currencyByCode(settings.currency);
  return {
    t: (key: StringKey, vars?: Vars) => translate(settings.language, key, vars),
    money: (minor: number) => formatMoney(minor, currency, settings.language, { trim: true }),
    date: (date: string) => formatDate(date, settings.language, 'short'),
  };
};

const sendBudgetAlerts = async () => {
  const alerts = collectAlerts(db, today(), Date.now());
  if (!alerts.length) return;
  const { t, money } = text();
  const allowed = await notificationsAllowed();
  for (const a of alerts) {
    const category = db.select().from(categories).where(eq(categories.id, a.categoryId)).get();
    if (!category) continue;
    const name = category.builtIn && isStringKey(category.builtIn) ? t(category.builtIn) : category.name;
    const vars = { name, spent: money(a.spent), limit: money(a.room), percent: percentOf(a.spent, a.room), over: money(a.spent - a.room), left: money(a.room - a.spent) };
    const [title, body] =
      a.threshold === OVER ? [t('alertOverTitle', vars), t('alertOverBody', vars)]
      : a.threshold === 100 ? [t('alertFullTitle', vars), t('alertFullBody', vars)]
      : [t('alertNearTitle', vars), t('alertNearBody', vars)];
    if (allowed) await sendNow(title, body, `/envelope/${a.categoryId}`);
    else showToast(`${title}. ${body}`, { tone: 'attention' });
  }
};

const describe = (r: Reminder): Omit<PlannedNotification, 'at'> => {
  const { t, money, date } = text();
  switch (r.kind) {
    case 'jar':
      return { title: t('remindJarTitle', { name: r.name }), body: t('remindJarBody'), url: `/jar/${r.id}` };
    case 'debt':
      return {
        title: t(r.direction === 'i_owe' ? 'remindIOweTitle' : 'remindOwedTitle', { name: r.name }),
        body: t('remindDueBody', { amount: money(r.amount), date: date(r.due) }), url: `/debt/${r.id}`,
      };
    case 'charge':
      return { title: r.name, body: t('remindChargeBody', { amount: money(r.amount), date: date(r.due) }), url: '/subscriptions' };
    case 'zakat':
      return { title: t('remindZakatTitle'), body: t('remindZakatBody', { date: date(r.due) }), url: '/zakat' };
  }
};

const syncReminders = async () => {
  if (!(await notificationsAllowed())) return;
  const now = new Date();
  const from = now.getHours() < REMINDER_HOUR ? today() : addDays(today(), 1);
  const reminders = buildReminders({ jars: listJars(db), debts: listDebts(db), rules: listRules(db), hawl: openHawl(db) }, from);
  await replaceReminders(reminders.map((r) => ({ ...describe(r), at: toLocalDate(r.date, REMINDER_HOUR) })));
};

let timer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<void> = Promise.resolve();

/** One update at a time: two overlapping updates would leave duplicate reminders. */
const queueReminders = () => {
  clearTimeout(timer);
  timer = setTimeout(() => { running = running.then(syncReminders).catch(console.warn); }, 800);
};

/** Sends new budget alerts now and updates reminders shortly after the last write. */
export const afterWrite = () => {
  sendBudgetAlerts().catch(console.warn);
  queueReminders();
};

/** Asks for permission if needed, then schedules what was saved before it was given. */
export const requestNotifications = async (): Promise<boolean> => {
  const allowed = await askPermission();
  if (allowed) queueReminders();
  return allowed;
};
