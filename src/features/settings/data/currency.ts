import { ne } from 'drizzle-orm';
import { accounts, priceQuotes } from '@/core/db/schema';
import type { AppDb } from '@/core/db/types';
import { CURRENCIES, currencyByCode } from '@/core/money/money';
import { getSettings, updateSettings } from './settings';

/** Once there is data, only currencies with the same number of decimals keep amounts correct. */
export const currencyChoices = (db: AppDb) => {
  const started = db.select({ id: accounts.id }).from(accounts).limit(1).get() !== undefined;
  const { exponent } = currencyByCode(getSettings(db).currency);
  return { started, choices: started ? CURRENCIES.filter((c) => c.exponent === exponent) : [...CURRENCIES] };
};

/** Relabels amounts. Metal and coin prices belong to the old currency, so they are removed. */
export const changeCurrency = (db: AppDb, currency: string) =>
  db.transaction((tx) => {
    updateSettings(tx, { currency });
    tx.delete(priceQuotes).where(ne(priceQuotes.kind, 'other')).run();
  });
