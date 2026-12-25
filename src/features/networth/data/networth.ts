import { assets } from '@/core/db/schema';
import type { AppDb } from '@/core/db/types';
import { cashEvents } from '@/features/accounts/data/accounts';
import { loadQuotes } from '@/features/assets/data/assets';
import { debtEvents } from '@/features/debts/data/debts';
import type { NetWorthInput } from '../logic/networth';

export const loadNetWorth = (db: AppDb, exponent: number): NetWorthInput => ({
  cash: cashEvents(db),
  owedToMe: debtEvents(db, 'owed_to_me'),
  iOwe: debtEvents(db, 'i_owe'),
  assets: db.select().from(assets).all(),
  quotes: loadQuotes(db),
  exponent,
});
