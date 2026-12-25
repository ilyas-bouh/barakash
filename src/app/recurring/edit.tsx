import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { confirm, haptic, useApp, write } from '@/core/app';
import { today as currentDay } from '@/core/dates/dates';
import type { RecurringRule } from '@/core/db/schema';
import { minorToPlain, parseAmount } from '@/core/money/money';
import { requestNotifications } from '@/core/effects';
import { back, toId } from '@/core/routes';
import { useDb } from '@/core/store';
import { useAccountOptions } from '@/features/accounts/components/useAccountOptions';
import { deleteRule, listRules, postDueRules, saveRule, setRuleActive } from '@/features/recurring/data/recurring';
import { listCategories } from '@/features/transactions/data/categories';
import { AmountInput, Button, Card, DateInput, Input, SaveBar, Screen, Segmented, Select, Toggle } from '@/ui';

export default function EditRule() {
  const params = useLocalSearchParams<{ id?: string; kind?: string }>();
  const id = toId(params.id);
  const { t, today, currency, categoryName } = useApp();
  const row = useDb((db) => listRules(db).find((r) => r.id === id), [id]);
  const kind = row?.kind ?? (params.kind === 'subscription' ? 'subscription' : 'standard');
  const subscription = kind === 'subscription';
  const { options: accounts, defaultId } = useAccountOptions(row?.accountId);
  const all = useDb((db) => listCategories(db));
  const [type, setType] = useState<RecurringRule['type']>(row?.type ?? 'expense');
  const [name, setName] = useState(row?.name ?? '');
  const [amount, setAmount] = useState(row ? minorToPlain(row.amountMinor, currency.exponent) : '');
  const [chosenAccount, setAccount] = useState(row?.accountId);
  const accountId = chosenAccount ?? defaultId;
  const [categoryId, setCategoryId] = useState<number | undefined>(row?.categoryId ?? (subscription ? all.find((c) => c.builtIn === 'catSubscriptions')?.id : undefined));
  const [frequency, setFrequency] = useState<RecurringRule['frequency']>(row?.frequency ?? 'monthly');
  const [every, setEvery] = useState(String(row?.every ?? 1));
  const [anchorDate, setAnchor] = useState(row?.anchorDate ?? today);
  const [endDate, setEnd] = useState(row?.endDate ?? null);
  const [autoPost, setAutoPost] = useState(row?.autoPost ?? true);
  const [remind, setRemind] = useState<number>(row ? (row.remindDays ?? -1) : subscription ? 2 : -1);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  const save = () => {
    const amountMinor = parseAmount(amount, currency.exponent);
    const n = Number(every);
    const found = {
      name: name.trim() ? undefined : t('required'),
      amount: amountMinor ? undefined : t('invalidAmount'),
      account: accountId ? undefined : t('required'),
      every: Number.isInteger(n) && n >= 1 && n <= 99 ? undefined : t('between1And99'),
      end: endDate && endDate < anchorDate ? t('endBeforeStart') : undefined,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    const result = write((db) => {
      const saved = saveRule(db, {
        kind, name: name.trim(), type, amountMinor: amountMinor!, accountId: accountId!, categoryId: categoryId ?? null, frequency, every: n,
        anchorDate, endDate, autoPost, remindDays: remind < 0 ? null : remind, note: row?.note ?? '',
      }, id);
      postDueRules(db, currentDay());
      return saved;
    });
    if (!result.ok) return;
    haptic('success');
    if (remind >= 0) requestNotifications().catch(() => undefined);
    back();
  };
  const remove = () => confirm(t, 'deleteRule', 'deleteRuleBody', 'delete', () => {
    if (write((db) => deleteRule(db, id!)).ok) back();
  });

  return (
    <Screen title={t(subscription ? (id ? 'editSubscription' : 'addSubscription') : id ? 'editRecurring' : 'addRecurring')} footer={<SaveBar onSave={save} onDelete={id ? remove : undefined} />}>
      {!subscription && (
        <Segmented value={type} onChange={(v) => { setType(v); setCategoryId(undefined); }} options={[{ value: 'expense', label: t('expense') }, { value: 'income', label: t('income') }]} />
      )}
      <Input label={t('name')} value={name} onChangeText={setName} error={errors.name} placeholder={t(subscription ? 'subscriptionNameHint' : 'recurringNameHint')} maxLength={60} />
      <AmountInput label={t('amount')} value={amount} onChangeText={setAmount} error={errors.amount} placeholder="0" />
      <Segmented value={frequency} onChange={setFrequency} options={[{ value: 'weekly', label: t('weekly') }, { value: 'monthly', label: t('monthly') }, { value: 'yearly', label: t('yearly') }]} />
      <Input label={t('repeatEvery')} value={every} onChangeText={setEvery} keyboardType="number-pad" error={errors.every} suffix={t(frequency === 'weekly' ? 'weeks' : frequency === 'monthly' ? 'months' : 'years')} maxLength={2} />
      <DateInput label={t(subscription ? 'firstCharge' : 'firstDate')} value={anchorDate} onChange={(d) => d && setAnchor(d)} hint={t('firstDateHint')} />
      <DateInput label={t('endDate')} value={endDate} onChange={setEnd} optional min={anchorDate} error={errors.end} />
      <Select label={t('account')} value={accountId} options={accounts} onChange={setAccount} error={errors.account} />
      <Select label={t('category')} value={categoryId} options={all.filter((c) => c.kind === type).map((c) => ({ value: c.id, label: categoryName(c), icon: c.icon, color: c.color }))} onChange={setCategoryId} />
      <Select
        label={t('reminder')}
        value={remind}
        options={[{ value: -1, label: t('noReminder') }, { value: 0, label: t('sameDay') }, { value: 1, label: t('dayBefore') }, ...[2, 3, 7].map((n) => ({ value: n, label: t('daysBefore', { n }) }))]}
        onChange={setRemind}
      />
      <Card padded={false}><Toggle label={t('autoRecord')} note={t('autoRecordNote')} value={autoPost} onChange={setAutoPost} /></Card>
      {row && <Button kind="plain" icon={row.active ? 'pause-circle-outline' : 'play-circle-outline'} label={t(row.active ? 'pause' : 'resume')} onPress={() => { if (write((db) => setRuleActive(db, row, !row.active, today)).ok) back(); }} />}
    </Screen>
  );
}
