import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useApp } from '@/core/app';
import { go, toId } from '@/core/routes';
import { useDb } from '@/core/store';
import { STATUS, useNearPercent, useStatusText } from '@/features/budget/components/EnvelopeRow';
import { loadBudget } from '@/features/budget/data/budget';
import { envelopeStatus, spendingRoom } from '@/features/budget/logic/budget';
import { TransactionItem } from '@/features/transactions/components/TransactionItem';
import { listCategories } from '@/features/transactions/data/categories';
import { listTransactions } from '@/features/transactions/data/transactions';
import { Bar, Button, Card, Empty, Icon, IconButton, Line, List, Money, Screen, Section, space, Text, useColors, Tile } from '@/ui';

export default function EnvelopeDetail() {
  const params = useLocalSearchParams<{ id: string; periodId?: string }>();
  const id = toId(params.id);
  const { t, today, money, date, categoryName } = useApp();
  const colors = useColors();
  const near = useNearPercent();
  const statusText = useStatusText();
  const category = useDb((db) => listCategories(db, true).find((c) => c.id === id), [id]);
  const budget = useDb((db) => loadBudget(db, today, toId(params.periodId)), [today, params.periodId]);
  const { period, periods, history, isCurrent } = budget;
  const rows = useDb(
    (db) => (id ? listTransactions(db, { categoryId: id, from: period.start, to: period.end, types: ['expense'] }) : []), [id, period.start, period.end]);
  const e = id ? budget.envelopes.get(id) : undefined;
  if (!category || !e) return <Screen title=""><Empty icon="email-outline" title={t('notFound')} body={t('notFoundBody')} /></Screen>;

  const room = spendingRoom(e);
  const status = envelopeStatus(e, near);
  const share = room === null ? 0 : room <= 0 ? 1 : e.spent / room;
  const past = periods.filter((p) => p.start < period.start).slice(-6).reverse();
  return (
    <Screen
      title={categoryName(category)}
      right={() => <IconButton icon="pencil-outline" label={t('edit')} onPress={() => go('/category/edit', { id })} />}
    >
      <Card>
        <View style={{ flexDirection: 'row', gap: space.lg, alignItems: 'center' }}>
          <Tile icon={category.icon} color={category.color} size={64} />
          <View style={{ flex: 1 }}>
            <Text variant="label" tone="muted">{`${date(period.start, 'short')} \u2013 ${date(period.end, 'short')}`}</Text>
            <Money minor={e.spent} variant="hero" adjustsFontSizeToFit numberOfLines={1} />
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
              <Icon name={STATUS[status].icon} tone={STATUS[status].tone} size={18} />
              <Text variant="label" tone={STATUS[status].tone} style={{ flex: 1 }}>{statusText(e, status)}</Text>
            </View>
          </View>
        </View>
        {room !== null && <Bar value={share} height={7} end="line" color={status === 'over' ? colors.danger : status === 'ok' ? undefined : colors.attention} />}
        {e.baseLimit !== null && <Line label={t('monthlyLimit')} value={money(e.baseLimit)} />}
        {e.limitCarry !== 0 && <Line label={t('rolledOver')} value={money(e.limitCarry, { signed: true })} />}
        {e.moved !== 0 && <Line label={t('movedMoney')} value={money(e.moved, { signed: true })} />}
        {e.funded && (
          <>
            <Line label={t('assigned')} value={money(e.assigned)} />
            <Line strong label={t('inEnvelopeLabel')} value={money(e.available)} tone={e.available < 0 ? 'danger' : 'ink'} />
          </>
        )}
      </Card>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button grow kind="soft" label={t(e.baseLimit === null ? 'setLimit' : 'changeLimit')} onPress={() => go('/category/edit', { id })} />
        {isCurrent && <Button grow kind="soft" label={t('moveMoney')} onPress={() => go('/budget/move', { to: id })} />}
      </View>
      <Section title={t('transactions')}>
        {rows.length ? <List>{rows.map((r) => <TransactionItem key={r.id} row={r} />)}</List>
          : <Empty icon="receipt-text-outline" title={t('nothingSpent')} body={t('nothingSpentBody')} />}
      </Section>
      {past.length > 0 && (
        <Section title={t('pastMonths')}>
          <Card>
            {past.map((p) => {
              const old = history.get(p.id)!.get(category.id)!;
              const oldRoom = spendingRoom(old);
              return <Line key={p.id} label={date(p.start, 'month')} value={oldRoom === null ? money(old.spent) : `${money(old.spent, { bare: true })} / ${money(oldRoom)}`} tone={oldRoom !== null && old.spent > oldRoom ? 'danger' : 'ink'} note={oldRoom !== null && old.spent > oldRoom ? t('statusOver') : undefined} />;
            })}
          </Card>
        </Section>
      )}
    </Screen>
  );
}
