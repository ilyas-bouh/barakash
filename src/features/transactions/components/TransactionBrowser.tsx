import { useMemo, useState, type ReactElement } from 'react';
import { ScrollView, SectionList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/core/app';
import { addDays, addMonths, type ISODate } from '@/core/dates/dates';
import type { StringKey } from '@/core/i18n/translate';
import { go } from '@/core/routes';
import { useDb } from '@/core/store';
import { listAccounts } from '@/features/accounts/data/accounts';
import { ensurePeriod } from '@/features/budget/data/budget';
import { Card, Chip, Empty, Input, OptionSheet, space, Text, useColors, type Option } from '@/ui';
import { listCategories } from '../data/categories';
import { listTransactions, type TransactionFilter, type TransactionRow } from '../data/transactions';
import { TransactionItem } from './TransactionItem';

export type RangeKey = 'all' | 'period' | 'last' | 'quarter' | 'year' | 'custom';
const RANGES: [RangeKey, StringKey][] = [['all', 'rangeAll'], ['period', 'rangeThisMonth'], ['last', 'rangeLastMonth'], ['quarter', 'range3Months'], ['year', 'rangeThisYear']];
const TYPES: [TransactionRow['type'] | 'all', StringKey][] = [['all', 'allTypes'], ['expense', 'expense'], ['income', 'income'], ['transfer', 'transfer']];

export interface BrowserStart {
  range?: RangeKey;
  from?: ISODate;
  to?: ISODate;
  accountId?: number;
  categoryId?: number | null;
  type?: TransactionRow['type'];
}

export const TransactionBrowser = ({ start = {}, header, bottomSpace = 0 }: { start?: BrowserStart; header?: ReactElement; bottomSpace?: number }) => {
  const { t, date, money, today, categoryName } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [range, setRange] = useState<RangeKey>(start.from ? 'custom' : (start.range ?? 'all'));
  const [type, setType] = useState<TransactionRow['type'] | 'all'>(start.type ?? 'all');
  const [accountId, setAccountId] = useState<number>(start.accountId ?? 0);
  // 0 is every category and -1 is "no category".
  const [categoryId, setCategoryId] = useState<number>(start.categoryId === null ? -1 : (start.categoryId ?? 0));
  const [sheet, setSheet] = useState<'range' | 'type' | 'account' | 'category' | null>(null);

  const accounts = useDb((db) => listAccounts(db, today), [today]);
  const categories = useDb((db) => listCategories(db, true));
  const rows = useDb((db) => {
    const period = ensurePeriod(db, today);
    const between: Record<RangeKey, [ISODate?, ISODate?]> = {
      all: [], period: [period.start, period.end], last: [ensurePeriod(db, addDays(period.start, -1)).start, addDays(period.start, -1)],
      quarter: [addMonths(period.start, -2), period.end], year: [`${today.slice(0, 4)}-01-01`, today], custom: [start.from, start.to],
    };
    const [from, to] = between[range];
    const needle = search.trim().toLocaleLowerCase();
    const filter: TransactionFilter = {
      from, to, search, accountId: accountId || undefined, categoryId: categoryId === -1 ? null : categoryId || undefined,
      types: type === 'all' ? undefined : [type],
      searchCategoryIds: needle ? categories.filter((c) => categoryName(c).toLocaleLowerCase().includes(needle)).map((c) => c.id) : undefined,
    };
    return listTransactions(db, filter);
  }, [range, search, accountId, categoryId, type, today, categories, start.from, start.to]);

  const sections = useMemo(() => {
    const map = new Map<ISODate, TransactionRow[]>();
    for (const r of rows) (map.get(r.date) ?? map.set(r.date, []).get(r.date)!).push(r);
    return [...map].map(([day, data]) => ({ day, data }));
  }, [rows]);

  const filtered = search.trim() !== '' || range !== 'all' || type !== 'all' || accountId !== 0 || categoryId !== 0;
  const total = rows.reduce((s, r) => s + (r.type === 'income' ? r.amountMinor : r.type === 'expense' ? -r.amountMinor : 0), 0);
  const clear = () => { setSearch(''); setRange('all'); setType('all'); setAccountId(0); setCategoryId(0); };

  const rangeOptions: Option<RangeKey>[] = RANGES.map(([value, label]) => ({ value, label: t(label) }));
  if (start.from && start.to) rangeOptions.push({ value: 'custom', label: `${date(start.from, 'short')} \u2013 ${date(start.to, 'short')}` });
  const typeOptions = TYPES.map(([value, label]) => ({ value, label: t(label) }));
  const accountOptions: Option<number>[] = [{ value: 0, label: t('allAccounts') }, ...accounts.map((a) => ({ value: a.id, label: a.name, icon: a.icon, color: a.color }))];
  const categoryOptions: Option<number>[] = [
    { value: 0, label: t('allCategories') }, { value: -1, label: t('uncategorized') },
    ...categories.map((c) => ({ value: c.id, label: categoryName(c), icon: c.icon, color: c.color })),
  ];
  const labelOf = <T,>(options: Option<T>[], value: T) => options.find((o) => o.value === value)?.label ?? '';

  return (
    <>
      <SectionList
        style={{ flex: 1, backgroundColor: colors.bg }}
        sections={sections}
        keyExtractor={(r) => String(r.id)}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: insets.bottom + space.xl + bottomSpace }}
        ListHeaderComponent={
          <View style={{ gap: space.md, paddingTop: space.sm }}>
            {header}
            <Input label={t('search')} value={search} onChangeText={setSearch} placeholder={t('searchHint')} returnKeyType="search" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.lg }}>
              <Chip icon="calendar-range" label={labelOf(rangeOptions, range)} selected={range !== 'all'} onPress={() => setSheet('range')} />
              <Chip icon="filter-variant" label={labelOf(typeOptions, type) || t('other')} selected={type !== 'all'} onPress={() => setSheet('type')} />
              <Chip icon="wallet-outline" label={labelOf(accountOptions, accountId)} selected={accountId !== 0} onPress={() => setSheet('account')} />
              <Chip icon="shape-outline" label={labelOf(categoryOptions, categoryId)} selected={categoryId !== 0} onPress={() => setSheet('category')} />
              {filtered && <Chip icon="close" label={t('clear')} onPress={clear} />}
            </ScrollView>
            {filtered && rows.length > 0 && <Text variant="label" tone="muted">{t('resultCount', { n: rows.length, total: money(total, { signed: true }) })}</Text>}
          </View>
        }
        ListEmptyComponent={
          <View style={{ marginTop: space.lg }}>
            {filtered
              ? <Empty icon="magnify" title={t('noResults')} body={t('noResultsBody')} action={t('clearFilters')} onAction={clear} />
              : <Empty icon="receipt-text-outline" title={t('noTransactions')} body={t('noTransactionsBody')} action={t('addTransaction')} onAction={() => go('/transaction/new')} />}
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Text variant="label" tone="muted" accessibilityRole="header" style={{ marginTop: space.lg, marginBottom: space.xs }}>{date(section.day, 'weekday')}</Text>
        )}
        renderItem={({ item }) => (
          <Card padded={false}><TransactionItem row={item} perspective={accountId || undefined} /></Card>
        )}
      />
      <OptionSheet visible={sheet === 'range'} title={t('period')} options={rangeOptions} value={range} onSelect={setRange} onClose={() => setSheet(null)} />
      <OptionSheet visible={sheet === 'type'} title={t('type')} options={typeOptions} value={type} onSelect={setType} onClose={() => setSheet(null)} />
      <OptionSheet visible={sheet === 'account'} title={t('account')} options={accountOptions} value={accountId} onSelect={setAccountId} onClose={() => setSheet(null)} />
      <OptionSheet visible={sheet === 'category'} title={t('category')} options={categoryOptions} value={categoryId} onSelect={setCategoryId} onClose={() => setSheet(null)} />
    </>
  );
};
