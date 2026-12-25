import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useApp } from '@/core/app';
import { addDays } from '@/core/dates/dates';
import { percentOf } from '@/core/money/money';
import { go } from '@/core/routes';
import { useDb } from '@/core/store';
import { listAccounts } from '@/features/accounts/data/accounts';
import { useNearPercent } from '@/features/budget/components/EnvelopeRow';
import { ensurePeriod, loadBudget } from '@/features/budget/data/budget';
import { envelopeStatus, spendingRoom } from '@/features/budget/logic/budget';
import { BudgetRing, type RingSlice } from '@/features/dashboard/components/BudgetRing';
import { topSlices } from '@/features/dashboard/logic/ring';
import { loadNetWorth } from '@/features/networth/data/networth';
import { netWorthOn } from '@/features/networth/logic/networth';
import { RuleRow } from '@/features/recurring/components/RuleRow';
import { ToConfirm } from '@/features/recurring/components/ToConfirm';
import { listRules } from '@/features/recurring/data/recurring';
import { TransactionItem } from '@/features/transactions/components/TransactionItem';
import { listCategories } from '@/features/transactions/data/categories';
import { listTransactions, totalsByCategory } from '@/features/transactions/data/transactions';
import { CountUp, Empty, HeroScreen, Icon, List, Section, space, Tag, Text, Tile, useColors } from '@/ui';

const CARD = 166;

export default function Home() {
  const { t, today, money, currency, categoryName } = useApp();
  const { width } = useWindowDimensions();
  const colors = useColors();
  const near = useNearPercent();
  const [selected, setSelected] = useState<string | null>(null);

  const accounts = useDb((db) => listAccounts(db, today).filter((a) => !a.archived), [today]);
  const hasAccounts = useDb((db) => listAccounts(db, today).length > 0, [today]);
  const worth = useDb((db) => {
    const input = loadNetWorth(db, currency.exponent);
    const now = netWorthOn(input, today).total;
    return { now, change: now - netWorthOn(input, ensurePeriod(db, today).start).total };
  }, [today, currency.exponent]);
  const budget = useDb((db) => loadBudget(db, today), [today]);
  const categories = useDb((db) => new Map(listCategories(db, true).map((c) => [c.id, c])));
  const spending = useDb((db) => totalsByCategory(db, 'expense', budget.period.start, today), [budget.period.start, today]);
  const recent = useDb((db) => listTransactions(db, {}, 5));
  const upcoming = useDb((db) => listRules(db, 'subscription').filter((r) => r.active && r.nextDate && r.nextDate <= addDays(today, 14)).slice(0, 3), [today]);

  const limited = [...budget.envelopes.values()].filter((e) => (spendingRoom(e) ?? 0) > 0 && categories.has(e.categoryId));
  const warnings = [...budget.envelopes.values()].filter((e) => ['near', 'reached', 'over'].includes(envelopeStatus(e, near))).length;
  // With limits the ring shows the plan. Without any it shows where the money went.
  const parts = limited.length ? limited.map((e) => ({ id: e.categoryId as number | null, value: spendingRoom(e)! })) : spending.map((r) => ({ id: r.categoryId, value: r.total }));
  const slices = topSlices<RingSlice>(
    parts.map(({ id, value }) => {
      const c = id === null ? undefined : categories.get(id);
      return { key: String(id), label: c ? categoryName(c) : t('uncategorized'), icon: c?.icon ?? 'help', value };
    }), 5, (value) => ({ key: 'rest', label: t('other'), icon: 'dots-horizontal', value }));
  const change = worth.now - worth.change > 0 && worth.change !== 0 ? percentOf(Math.abs(worth.change), worth.now - worth.change) : 0;

  return (
    <HeroScreen
      hero={
        <View style={{ paddingTop: space.lg, paddingBottom: space.sm, gap: space.lg }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('netWorth')}: ${money(worth.now)}. ${t('tabWealth')}`}
            onPress={() => go('/wealth')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg }}
          >
            <View style={{ flex: 1 }}>
              <Text variant="label" weight="400" tone="heroMuted">{t('netWorth')}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <CountUp minor={worth.now} options={{ trim: true }} variant="title" numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1 }} />
                {change > 0 && <Tag label={`${worth.change > 0 ? '+' : '\u2212'}${change}%`} trend={worth.change > 0 ? 'up' : 'down'} />}
              </View>
            </View>
            <Tile round icon="wallet-outline" color={colors.ink} size={46} />
          </Pressable>
          {hasAccounts && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 6 }}>
              {accounts.map((a) => (
                <HeroCard
                  key={a.id} icon={a.icon} color={a.color} name={a.name} minor={a.balance} action={t('addMoney')}
                  onPress={() => go(`/account/${a.id}`)} onAction={() => go('/transaction/new', { type: 'income', accountId: a.id })}
                />
              ))}
              <AddCard label={t('addAccount')} />
            </ScrollView>
          )}
        </View>
      }
    >
      {!hasAccounts ? (
        <Empty icon="wallet-plus-outline" title={t('welcomeTitle')} body={t('noAccountsBody')} action={t('addAccount')} onAction={() => go('/account/edit')} />
      ) : (
        <>
          <Section title={t('budgeting')} action={{ label: t('viewAnalytics'), onPress: () => go('/report') }}>
            {slices.length ? (
              <BudgetRing
                caption={t(limited.length ? 'monthlyBudget' : 'spentThisMonth')} total={parts.reduce((s, p) => s + p.value, 0)}
                slices={slices} selected={selected} onSelect={setSelected} size={Math.min(180, width * 0.43)}
              />
            ) : <Empty icon="chart-donut" title={t('noBudgets')} body={t('noBudgetsBody')} action={t('goalsAndBudget')} onAction={() => go('/budget')} />}
            {warnings > 0 && (
              <Pressable accessibilityRole="button" onPress={() => go('/budget')} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space.xs }}>
                <Icon name="alert-outline" tone="attention" size={18} />
                <Text variant="label" tone="attention" style={{ flex: 1 }}>{t('budgetsNeedAttention', { n: warnings })}</Text>
                <Icon name="chevron-right" tone="attention" size={18} />
              </Pressable>
            )}
          </Section>

          <ToConfirm />

          <Section title={t('tabActivity')} action={{ label: t('seeAll'), onPress: () => go('/activity') }}>
            {recent.length ? <List>{recent.map((r) => <TransactionItem key={r.id} row={r} />)}</List>
              : <Empty icon="receipt-text-outline" title={t('noTransactions')} body={t('noTransactionsBody')} action={t('addTransaction')} onAction={() => go('/transaction/new')} />}
          </Section>

          {upcoming.length > 0 && (
            <Section title={t('upcomingSubscriptions')} action={{ label: t('seeAll'), onPress: () => go('/subscriptions') }}>
              <List>{upcoming.map((r) => <RuleRow key={r.id} rule={r} category={categories.get(r.categoryId ?? 0)} />)}</List>
            </Section>
          )}
        </>
      )}
    </HeroScreen>
  );
}

/** An account on the hero, with its balance and a quick way to add money. */
const HeroCard = ({ icon, color, name, minor, action, onPress, onAction }: {
  icon: string; color: string; name: string; minor: number; action: string; onPress: () => void; onAction: () => void;
}) => {
  const colors = useColors();
  return (
    <View style={{ width: CARD, padding: 12, borderRadius: 18, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.glassEdge }}>
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
        <Tile icon={icon} color={color} />
        <Text tone="heroMuted" numberOfLines={1} style={{ marginTop: 12 }}>{name}</Text>
        <CountUp minor={minor} options={{ trim: true }} variant="strong" tone={minor < 0 ? 'danger' : 'ink'} numberOfLines={1} adjustsFontSizeToFit style={{ marginTop: 4, fontSize: 17 }} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${action}: ${name}`}
        onPress={onAction}
        hitSlop={{ top: 6, bottom: 10, left: 6, right: 6 }}
        style={({ pressed }) => ({ marginTop: 11, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.glassButton, opacity: pressed ? 0.6 : 1 })}
      >
        <Text variant="label" numberOfLines={1}>{action}</Text>
      </Pressable>
    </View>
  );
};

const AddCard = ({ label }: { label: string }) => {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => go('/account/edit')}
      style={({ pressed }) => ({ width: 112, padding: 12, gap: space.sm, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.glassEdge, opacity: pressed ? 0.7 : 1 })}
    >
      <Icon name="plus" />
      <Text variant="label" center>{label}</Text>
    </Pressable>
  );
};
