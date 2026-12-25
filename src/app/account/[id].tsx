import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useApp, write } from '@/core/app';
import { go, toId } from '@/core/routes';
import { useDb } from '@/core/store';
import { listAccounts, setAccountArchived } from '@/features/accounts/data/accounts';
import { TransactionItem } from '@/features/transactions/components/TransactionItem';
import { listTransactions } from '@/features/transactions/data/transactions';
import { Button, Card, Empty, IconButton, Line, List, Money, Notice, Screen, Section, space, Text } from '@/ui';

export default function AccountDetail() {
  const id = toId(useLocalSearchParams<{ id: string }>().id);
  const { t, today, money } = useApp();
  const account = useDb((db) => listAccounts(db, today).find((a) => a.id === id), [id, today]);
  const rows = useDb((db) => (id ? listTransactions(db, { accountId: id }, 15) : []), [id]);
  if (!account) return <Screen title=""><Empty icon="wallet-outline" title={t('notFound')} body={t('notFoundBody')} /></Screen>;
  const free = account.balance - account.inJars;
  return (
    <Screen title={account.name} right={() => <IconButton icon="pencil-outline" label={t('edit')} onPress={() => go('/account/edit', { id })} />}>
      <Card>
        <Text variant="label" tone="muted">{t('balance')}</Text>
        <Money minor={account.balance} variant="hero" tone={account.balance < 0 ? 'danger' : 'ink'} />
        {account.inJars !== 0 && (
          <>
            <Line label={t('inJars')} value={money(account.inJars)} />
            <Line label={t('freeMoney')} value={money(free)} tone={free < 0 ? 'danger' : 'ink'} />
          </>
        )}
      </Card>
      {free < 0 && account.inJars > 0 && <Notice>{t('jarsExceedAccount')}</Notice>}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button grow kind="soft" icon="plus" label={t('add')} onPress={() => go('/transaction/new', { accountId: id })} />
        <Button grow kind="soft" icon="swap-horizontal" label={t('transfer')} onPress={() => go('/transaction/new', { accountId: id, type: 'transfer' })} />
      </View>
      <Section title={t('recentTransactions')} action={rows.length ? { label: t('seeAll'), onPress: () => go('/transactions', { accountId: id }) } : undefined}>
        {rows.length ? <List>{rows.map((r) => <TransactionItem key={r.id} row={r} perspective={id} />)}</List>
          : <Empty icon="receipt-text-outline" title={t('noTransactions')} body={t('noTransactionsBody')} />}
      </Section>
      <Button kind="plain" icon={account.archived ? 'archive-arrow-up-outline' : 'archive-arrow-down-outline'} label={t(account.archived ? 'unarchive' : 'archive')} onPress={() => write((db) => setAccountArchived(db, account.id, !account.archived))} />
    </Screen>
  );
}
