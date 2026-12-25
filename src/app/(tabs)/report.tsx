import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useApp } from '@/core/app';
import { addDays, addMonths, minDate, type ISODate } from '@/core/dates/dates';
import type { StringKey } from '@/core/i18n/translate';
import { go } from '@/core/routes';
import { useDb } from '@/core/store';
import { ensurePeriod, listPeriods, loadBudget } from '@/features/budget/data/budget';
import { plannedIn } from '@/features/budget/logic/budget';
import { Allocation, CategoryBars, type Slice } from '@/features/dashboard/components/Bars';
import { CashflowChart } from '@/features/dashboard/components/CashflowChart';
import { Gauge } from '@/features/dashboard/components/Gauge';
import { TrendChart } from '@/features/dashboard/components/TrendChart';
import { sampleDates } from '@/features/dashboard/logic/scale';
import { loadNetWorth } from '@/features/networth/data/networth';
import { netWorthOn, savingsRate } from '@/features/networth/logic/networth';
import { TransactionItem } from '@/features/transactions/components/TransactionItem';
import { listCategories } from '@/features/transactions/data/categories';
import { firstActivityDate, listTransactions, totalOf, totalsByCategory } from '@/features/transactions/data/transactions';
import { Card, Chip, CountUp, Empty, HeroScreen, IconButton, Line, List, Section, Segmented, space, Text } from '@/ui';
import { TitleBar } from '@/ui/Layout';

type Range = 'month' | 'last' | 'quarter' | 'half' | 'year' | 'all';
const RANGES: [Range, StringKey][] = [
  ['month', 'rangeThisMonth'], ['last', 'rangeLastMonth'], ['quarter', 'range3Months'], ['half', 'range6Months'], ['year', 'range12Months'], ['all', 'rangeAll'],
];

export default function Report() {
  const { t, today, money, currency, categoryName } = useApp();
  const { width } = useWindowDimensions();
  const [range, setRange] = useState<Range>('month');
  const [mode, setMode] = useState<'worth' | 'spending'>('spending');

  const { from, to } = useDb((db): { from: ISODate; to: ISODate } => {
    const period = ensurePeriod(db, today);
    if (range === 'last') {
      const last = ensurePeriod(db, addDays(period.start, -1));
      return { from: last.start, to: last.end };
    }
    const months = { month: 0, quarter: -2, half: -5, year: -11 };
    const start = range === 'all' ? minDate(firstActivityDate(db) ?? period.start, period.start) : addMonths(period.start, months[range]);
    return { from: start, to: today };
  }, [range, today]);

  const worth = useDb((db) => {
    const input = loadNetWorth(db, currency.exponent);
    const first = firstActivityDate(db);
    const start = first && first > from ? minDate(first, to) : from;
    return { points: sampleDates(start, to, 32).map((d) => netWorthOn(input, d)), now: netWorthOn(input, today) };
  }, [from, to, today, currency.exponent]);

  const flow = useDb((db) => {
    ensurePeriod(db, from);
    const income = totalOf(db, 'income', from, to);
    const expense = totalOf(db, 'expense', from, to);
    const months = listPeriods(db).filter((p) => p.start <= to).slice(-6)
      .map((p) => ({ start: p.start, end: p.end, income: totalOf(db, 'income', p.start, p.end), expense: totalOf(db, 'expense', p.start, p.end) }));
    const categories = new Map(listCategories(db, true).map((c) => [c.id, c]));
    const byCategory = totalsByCategory(db, 'expense', from, to).map((r) => {
      const c = r.categoryId === null ? undefined : categories.get(r.categoryId);
      return { id: r.categoryId, name: c ? categoryName(c) : t('uncategorized'), icon: c?.icon ?? 'help-circle-outline', total: r.total };
    });
    const budget = loadBudget(db, today);
    const periods = budget.periods.filter((p) => p.end >= from && p.start <= to);
    return { income, expense, months, byCategory, planned: plannedIn(periods.map((p) => budget.history.get(p.id)!)) };
  }, [from, to, today, categoryName, t]);
  const rows = useDb((db) => listTransactions(db, { from, to }, 5), [from, to]);

  const end = worth.points[worth.points.length - 1];
  const change = end.total - worth.points[0].total;
  const peak = Math.max(...worth.points.map((p) => p.total));
  const rate = savingsRate(flow.income, flow.expense);
  const slices: Slice[] = ([
    ['cash', 'cashAndAccounts'], ['gold', 'gold'], ['silver', 'silver'], ['crypto', 'crypto'], ['other', 'otherAssets'],
  ] as const).map(([key, label]) => ({ key, label: t(label), value: worth.now[key] })).filter((s) => s.value > 0);

  // Spending is measured against the limits of the period, or against income when there are none.
  const hasPlan = flow.planned.limit > 0;
  const spent = hasPlan ? flow.planned.spent : flow.expense;
  const against = hasPlan ? flow.planned.limit : flow.income;
  const reading = mode === 'spending'
    ? { caption: t(hasPlan ? 'spendingLimit' : 'income'), centre: against, fill: against > 0 ? spent / against : spent > 0 ? 1 : 0, badge: money(spent, { trim: true }), label: `${t('spending')}: ${money(spent)}. ${t(hasPlan ? 'spendingLimit' : 'income')}: ${money(against)}` }
    : { caption: t('netWorth'), centre: end.total, fill: peak > 0 ? end.total / peak : 0, badge: money(change, { signed: true, trim: true }), label: `${t('netWorth')}: ${money(end.total)}. ${t('changeInPeriod', { amount: money(change, { signed: true }) })}` };
  // Long amounts get smaller type so they stay inside the dial.
  const size = Math.min(38, (Math.min(width, 430) * 0.55) / (money(reading.centre, { trim: true }).length * 0.54));

  return (
    <HeroScreen
      hero={
        <>
          <TitleBar title={t('reportTitle')} onBack={() => go('/')}>
            <IconButton icon="tray-arrow-down" label={t('export')} onPress={() => go('/export')} />
          </TitleBar>
          <Gauge fill={reading.fill} badge={reading.badge} label={reading.label}>
            <Text variant="caption" weight="500">{reading.caption}</Text>
            <CountUp minor={reading.centre} options={{ trim: true }} variant="hero" tone="figure" numberOfLines={1} style={{ fontSize: size }} />
            <View style={{ alignSelf: 'stretch', marginTop: 8 }}>
              <Segmented glass value={mode} onChange={setMode} options={[{ value: 'worth', label: t('netWorth') }, { value: 'spending', label: t('spending') }]} />
            </View>
          </Gauge>
        </>
      }
    >
      <Section title={t('transactions')} action={rows.length ? { label: t('seeAll'), onPress: () => go('/transactions', { from, to }) } : undefined}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg, flexGrow: 0 }} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.lg }}>
          {RANGES.map(([value, label]) => <Chip key={value} label={t(label)} selected={range === value} onPress={() => setRange(value)} />)}
        </ScrollView>
        {rows.length ? <List>{rows.map((r) => <TransactionItem key={r.id} row={r} />)}</List>
          : <Empty icon="receipt-text-outline" title={t('noTransactions')} body={t('noTransactionsBody')} />}
      </Section>

      <Section title={t('incomeVsExpenses')}>
        <Card>
          <Line label={t('income')} value={money(flow.income)} />
          <Line label={t('expenses')} value={money(flow.expense)} />
          <Line strong label={t('saved')} value={money(flow.income - flow.expense, { signed: true })} tone={flow.income >= flow.expense ? 'success' : 'danger'} note={rate === null ? undefined : t('savingsRateIs', { n: rate })} />
          {flow.months.some((m) => m.income + m.expense > 0) && <CashflowChart months={flow.months} />}
        </Card>
      </Section>

      {flow.byCategory.length > 0 && (
        <Section title={t('spendingByCategory')} action={flow.byCategory.length > 6 ? { label: t('seeAll'), onPress: () => go('/transactions', { type: 'expense', from, to }) } : undefined}>
          <Card><CategoryBars items={flow.byCategory.slice(0, 6)} total={flow.expense} from={from} to={to} /></Card>
        </Section>
      )}

      <Section title={t('netWorth')} action={{ label: t('details'), onPress: () => go('/wealth') }}>
        <Card>
          {worth.points.length > 1 ? <TrendChart points={worth.points.map((p) => ({ date: p.date, value: p.total }))} /> : <Text variant="caption" tone="muted">{t('trendLater')}</Text>}
        </Card>
      </Section>

      {slices.length > 0 && <Section title={t('allocation')}><Card><Allocation slices={slices} /></Card></Section>}
    </HeroScreen>
  );
}
