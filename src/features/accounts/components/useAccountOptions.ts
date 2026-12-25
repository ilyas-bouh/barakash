import { useApp } from '@/core/app';
import { useDb } from '@/core/store';
import { listAccounts } from '../data/accounts';
import type { Option } from '@/ui';

/** Open accounts, with balances, ready for a Select. */
export const useAccountOptions = (alsoInclude?: number | null) => {
  const { today, money, settings } = useApp();
  const accounts = useDb((db) => listAccounts(db, today).filter((a) => !a.archived || a.id === alsoInclude), [today, alsoInclude]);
  const options: Option<number>[] = accounts.map((a) => ({ value: a.id, label: a.name, note: money(a.balance), icon: a.icon, color: a.color }));
  const usual = accounts.find((a) => a.id === settings.lastAccountId) ?? accounts[0];
  return { accounts, options, defaultId: usual?.id };
};
