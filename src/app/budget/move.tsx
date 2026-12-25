import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { haptic, useApp, write } from '@/core/app';
import { parseAmount } from '@/core/money/money';
import { back, toId } from '@/core/routes';
import { useDb } from '@/core/store';
import { loadBudget, moveMoney } from '@/features/budget/data/budget';
import { listCategories } from '@/features/transactions/data/categories';
import { AmountInput, SaveBar, Screen, Select, Text, type Option } from '@/ui';

export default function Move() {
  const params = useLocalSearchParams<{ to?: string }>();
  const { t, today, money, currency, categoryName } = useApp();
  const budget = useDb((db) => loadBudget(db, today), [today]);
  const categories = useDb((db) => listCategories(db).filter((c) => c.kind === 'expense'));
  // 0 stands for "left to assign".
  const [from, setFrom] = useState<number>(0);
  const [to, setTo] = useState<number | undefined>(toId(params.to));
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  const pool: Option<number> = { value: 0, label: t('leftToAssign'), note: money(budget.leftToAssign), icon: 'tray-full' };
  const all: Option<number>[] = [pool, ...categories.map((c) => ({
    value: c.id, label: categoryName(c), note: money(budget.envelopes.get(c.id)!.available), icon: c.icon, color: c.color,
  }))];
  const sources = all.filter((o) => o.value === 0 || budget.envelopes.get(o.value)!.available > 0);

  const save = () => {
    const minor = parseAmount(amount, currency.exponent);
    if (!minor) return setError(t('invalidAmount'));
    if (to === undefined || to === from) return setError(t('chooseTwoEnvelopes'));
    if (write((db) => moveMoney(db, from || null, to || null, minor, today)).ok) { haptic('success'); back(); }
  };
  return (
    <Screen title={t('moveMoney')} footer={<SaveBar label={t('moveMoney')} onSave={save} />}>
      <Text tone="muted">{t('moveHelp')}</Text>
      <Select label={t('from')} value={from} options={sources} onChange={(v) => { setFrom(v); setError(null); }} />
      <Select label={t('to')} value={to} options={all.filter((o) => o.value !== from)} onChange={(v) => { setTo(v); setError(null); }} />
      <AmountInput label={t('amount')} value={amount} onChangeText={(v) => { setAmount(v); setError(null); }} error={error} placeholder="0" />
    </Screen>
  );
}
