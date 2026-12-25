import { Stack, useLocalSearchParams } from 'expo-router';
import { useApp } from '@/core/app';
import { isISODate } from '@/core/dates/dates';
import { toId } from '@/core/routes';
import { TransactionBrowser } from '@/features/transactions/components/TransactionBrowser';
import { SheetScreen } from '@/ui';

/** Opened from charts, accounts and envelopes with filters already set. */
export default function Transactions() {
  const p = useLocalSearchParams<Record<'from' | 'to' | 'accountId' | 'categoryId' | 'type', string>>();
  const { t } = useApp();
  return (
    <SheetScreen>
      <Stack.Screen options={{ title: t('transactions') }} />
      <TransactionBrowser
        start={{
          from: isISODate(p.from) ? p.from : undefined, to: isISODate(p.to) ? p.to : undefined, accountId: toId(p.accountId),
          categoryId: p.categoryId === 'none' ? null : toId(p.categoryId),
          type: p.type === 'income' || p.type === 'expense' || p.type === 'transfer' ? p.type : undefined,
        }}
      />
    </SheetScreen>
  );
}
