import { categories, settings } from './schema';
import type { AppDb } from './types';

/** Built-in categories. `builtIn` is a translation key, so names follow the language. */
const EXPENSE = [
  ['catGroceries', 'cart-outline', '#2F8F6B'],
  ['catEatingOut', 'silverware-fork-knife', '#C8553D'],
  ['catTransport', 'bus', '#3D6FB6'],
  ['catHousing', 'home-outline', '#7A5BB5'],
  ['catBills', 'lightning-bolt-outline', '#B7860B'],
  ['catHealth', 'heart-pulse', '#C2417C'],
  ['catFamily', 'account-group-outline', '#2C8C99'],
  ['catShopping', 'shopping-outline', '#9A5A2E'],
  ['catTravel', 'airplane', '#4C7FD0'],
  ['catSubscriptions', 'calendar-sync-outline', '#5E6BB8'],
  ['catGiving', 'hand-heart-outline', '#5D8A2B'],
  ['catOther', 'dots-horizontal', '#6B7C79'],
] as const;

const INCOME = [
  ['catSalary', 'briefcase-outline', '#2F8F6B'],
  ['catBusiness', 'store-outline', '#3D6FB6'],
  ['catGift', 'gift-outline', '#C2417C'],
  ['catOtherIncome', 'plus-circle-outline', '#6B7C79'],
] as const;

/** Fills an empty database. Returns true on the very first run. */
export const seedDatabase = (db: AppDb): boolean =>
  db.transaction((tx) => {
    if (tx.select().from(settings).all().length) return false;
    tx.insert(settings).values({ id: 1 }).run();
    const rows = [
      ...EXPENSE.map(([builtIn, icon, color], i) => ({ kind: 'expense' as const, name: builtIn, builtIn, icon, color, sortOrder: i })),
      ...INCOME.map(([builtIn, icon, color], i) => ({ kind: 'income' as const, name: builtIn, builtIn, icon, color, sortOrder: i })),
    ];
    tx.insert(categories).values(rows).run();
    return true;
  });
