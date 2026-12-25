import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { confirm, haptic, useApp, write } from '@/core/app';
import { addDays, type ISODate } from '@/core/dates/dates';
import { minorToPlain, parseAmount } from '@/core/money/money';
import { back, go, toId } from '@/core/routes';
import { showToast, useDb } from '@/core/store';
import { useAccountOptions } from '@/features/accounts/components/useAccountOptions';
import { listJars } from '@/features/jars/data/jars';
import { listCategories } from '@/features/transactions/data/categories';
import { categoryUsage, deleteTransaction, getTransaction, saveTransaction } from '@/features/transactions/data/transactions';
import {
  Button, Chip, DatePicker, Empty, Icon, Input, OptionSheet, radius, SaveBar, Screen, Segmented, Select, Sheet, SheetScreen, space, Text, useColors, Tile,
} from '@/ui';

type Kind = 'expense' | 'income' | 'transfer';
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

/**
 * Quick add. For a new expense or income, tapping a category saves at once: amount, tap, done.
 * Existing entries use the same screen with a Save button.
 */
export default function TransactionScreen() {
  const params = useLocalSearchParams<{ id: string; type?: string; jarId?: string; accountId?: string }>();
  const id = toId(params.id);
  const { t, today, currency, money, date: formatDate, categoryName, language } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const row = useDb((db) => (id ? getTransaction(db, id) : undefined), [id]);
  const { options: accounts, defaultId } = useAccountOptions(row?.accountId);
  const jars = useDb((db) => listJars(db).filter((j) => j.saved > 0 || j.id === row?.jarId), [row?.jarId]);

  const [kind, setKind] = useState<Kind>(row ? (row.type as Kind) : params.type === 'income' || params.type === 'transfer' ? params.type : 'expense');
  const [amount, setAmount] = useState(row ? minorToPlain(row.amountMinor, currency.exponent) : '');
  const [day, setDay] = useState<ISODate>(row?.date ?? today);
  const [chosenAccount, setAccountId] = useState<number | undefined>(row?.accountId ?? toId(params.accountId));
  const accountId = chosenAccount ?? defaultId;
  const [toAccountId, setToAccountId] = useState<number | undefined>(row?.toAccountId ?? undefined);
  const [categoryId, setCategoryId] = useState<number | null>(row?.categoryId ?? null);
  const [jarId, setJarId] = useState<number | null>(row?.jarId ?? toId(params.jarId) ?? null);
  const [note, setNote] = useState(row?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'account' | 'jar' | 'note' | null>(null);
  const [picking, setPicking] = useState(false);

  const categories = useDb((db) => {
    const usage = categoryUsage(db, addDays(today, -90));
    return listCategories(db, true)
      .filter((c) => c.kind === kind && (!c.archived || c.id === row?.categoryId))
      .sort((a, b) => (usage.get(b.id) ?? 0) - (usage.get(a.id) ?? 0) || a.sortOrder - b.sortOrder);
  }, [kind, today, row?.categoryId]);

  if (id !== undefined && !row) {
    return <Screen title=""><Empty icon="receipt-text-remove-outline" title={t('notFound')} body={t('notFoundBody')} /></Screen>;
  }
  if (!accounts.length) {
    return <Screen title={t('addTransaction')}><Empty icon="wallet-plus-outline" title={t('noAccounts')} body={t('noAccountsBody')} action={t('addAccount')} onAction={() => go('/account/edit')} /></Screen>;
  }

  const press = (key: string) => {
    haptic('tap');
    setError(null);
    setAmount((current) => {
      if (key === 'back') return current.slice(0, -1);
      if (key === '.') return currency.exponent === 0 || current.includes('.') ? current : `${current || '0'}.`;
      const next = current === '0' ? key : current + key;
      const [whole, decimals = ''] = next.split('.');
      return whole.length > 10 || decimals.length > currency.exponent ? current : next;
    });
  };

  const save = (category: number | null) => {
    const amountMinor = parseAmount(amount, currency.exponent);
    if (!amountMinor) { haptic('warning'); return setError(t('enterAmountFirst')); }
    if (kind === 'transfer' && (!toAccountId || toAccountId === accountId)) { haptic('warning'); return setError(t('chooseTwoAccounts')); }
    const result = write((db) => saveTransaction(db, {
      type: kind, amountMinor, date: day, accountId: accountId!, toAccountId, categoryId: category, jarId, note,
    }, id));
    if (!result.ok) return;
    haptic('success');
    back();
    if (id === undefined) {
      showToast(t('savedAmount', { amount: money(amountMinor) }), { action: { label: t('undo'), run: () => write((db) => deleteTransaction(db, result.value)) } });
    }
  };

  const remove = () => confirm(t, 'deleteTransaction', 'deleteTransactionBody', 'delete', () => {
    if (write((db) => deleteTransaction(db, id!)).ok) back();
  });

  const account = accounts.find((a) => a.value === accountId);
  const jar = jars.find((j) => j.id === jarId);
  const dayLabel = day === today ? t('today') : day === addDays(today, -1) ? t('yesterday') : formatDate(day, 'short');
  const [whole, decimals] = (amount || '0').split('.');
  const shown = `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, language === 'fr' ? '\u202f' : ',')}${amount.includes('.') ? `${language === 'fr' ? ',' : '.'}${decimals}` : ''}`;

  return (
    <SheetScreen>
      <View style={{ flex: 1, paddingTop: space.md, paddingBottom: insets.bottom, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: id === undefined ? t('addTransaction') : t('editTransaction') }} />
      <View style={{ paddingHorizontal: space.lg, gap: space.md }}>
        <Segmented
          value={kind}
          onChange={(k) => { setKind(k); setCategoryId(null); setError(null); }}
          options={[{ value: 'expense', label: t('expense') }, { value: 'income', label: t('income') }, { value: 'transfer', label: t('transfer') }]}
        />
        <View style={{ alignItems: 'center', minHeight: 76, justifyContent: 'center' }} accessible accessibilityLabel={`${t('amount')}: ${shown} ${currency.code}`} accessibilityLiveRegion="polite">
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, direction: 'ltr' }}>
            <Text variant="hero" tone={amount ? 'ink' : 'muted'} style={{ fontVariant: ['tabular-nums'] }}>{shown}</Text>
            <Text variant="heading" tone="muted">{currency.code}</Text>
          </View>
          {error && <Text variant="label" tone="danger">{error}</Text>}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg, flexGrow: 0 }} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.lg }}>
          {kind !== 'transfer' && <Chip icon={account?.icon ?? 'wallet-outline'} label={account?.label ?? t('account')} onPress={() => setSheet('account')} />}
          <Chip icon="calendar-blank-outline" label={dayLabel} selected={day !== today} onPress={() => setPicking(true)} />
          <Chip icon="pencil-outline" label={note || t('note')} selected={note !== ''} onPress={() => setSheet('note')} />
          {kind === 'expense' && jars.length > 0 && <Chip icon="piggy-bank-outline" label={jar ? jar.name : t('payFromJar')} selected={jarId !== null} onPress={() => setSheet('jar')} />}
        </ScrollView>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: space.lg, gap: space.md }} keyboardShouldPersistTaps="handled">
        {kind === 'transfer' ? (
          <>
            <Select label={t('fromAccount')} value={accountId} options={accounts} onChange={setAccountId} />
            <Select label={t('toAccount')} value={toAccountId} options={accounts.filter((a) => a.value !== accountId)} onChange={setToAccountId} />
          </>
        ) : (
          <>
            {id === undefined && <Text variant="caption" tone="muted" center>{t('tapCategoryToSave')}</Text>}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {categories.map((c) => (
                <Pressable
                  key={c.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: categoryId === c.id }}
                  accessibilityLabel={categoryName(c)}
                  onPress={() => (id === undefined ? save(c.id) : setCategoryId(c.id))}
                  style={({ pressed }) => ({ width: '25%', alignItems: 'center', gap: 6, paddingVertical: space.sm, paddingHorizontal: 2, borderRadius: radius.md, backgroundColor: categoryId === c.id ? colors.primarySoft : pressed ? colors.sunken : 'transparent' })}
                >
                  <Tile icon={c.icon} color={c.color} size={48} round />
                  <Text variant="caption" center numberOfLines={2}>{categoryName(c)}</Text>
                  {categoryId === c.id && <View style={{ position: 'absolute', top: 4, end: 10 }}><Icon name="check-circle" tone="primary" size={18} /></View>}
                </Pressable>
              ))}
              <Pressable accessibilityRole="button" onPress={() => go('/category/edit', { kind })} style={{ width: '25%', alignItems: 'center', gap: 6, paddingVertical: space.sm }}>
                <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.muted }}><Icon name="plus" tone="muted" /></View>
                <Text variant="caption" center tone="muted">{t('newCategory')}</Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>

      <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.sm, borderTopWidth: 1, borderColor: colors.line }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', direction: 'ltr' }}>
          {KEYS.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={key === 'back' ? t('deleteDigit') : key === '.' ? t('decimalPoint') : key}
              onPress={() => press(key)}
              onLongPress={key === 'back' ? () => setAmount('') : undefined}
              style={({ pressed }) => ({ width: '33.33%', height: 50, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor: pressed ? colors.sunken : 'transparent' })}
            >
              {key === 'back' ? <Icon name="backspace-outline" size={24} /> : <Text variant="title" weight="500">{key === '.' && language === 'fr' ? ',' : key}</Text>}
            </Pressable>
          ))}
        </View>
        {(id !== undefined || kind === 'transfer') && <View style={{ paddingBottom: space.sm }}><SaveBar onSave={() => save(categoryId)} onDelete={id !== undefined ? remove : undefined} /></View>}
      </View>

      {picking && <DatePicker value={day} max={today} onPick={setDay} onClose={() => setPicking(false)} />}
      <OptionSheet visible={sheet === 'account'} title={t('account')} options={accounts} value={accountId} onSelect={setAccountId} onClose={() => setSheet(null)} />
      <OptionSheet
        visible={sheet === 'jar'}
        title={t('payFromJar')}
        options={[{ value: null as number | null, label: t('noJar') }, ...jars.map((j) => ({ value: j.id as number | null, label: j.name, note: money(j.saved), icon: j.icon, color: j.color }))]}
        value={jarId}
        onSelect={setJarId}
        onClose={() => setSheet(null)}
      />
      <Sheet form visible={sheet === 'note'} title={t('note')} onClose={() => setSheet(null)}>
        <View style={{ padding: space.lg, gap: space.lg }}>
          <Input label={t('note')} value={note} onChangeText={setNote} autoFocus maxLength={200} returnKeyType="done" onSubmitEditing={() => setSheet(null)} />
          <Button label={t('done')} onPress={() => setSheet(null)} />
        </View>
      </Sheet>
      </View>
    </SheetScreen>
  );
}
