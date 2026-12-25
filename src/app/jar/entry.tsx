import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { haptic, useApp, write } from '@/core/app';
import { minorToPlain, parseAmount } from '@/core/money/money';
import { back, toId } from '@/core/routes';
import { useDb } from '@/core/store';
import { useAccountOptions } from '@/features/accounts/components/useAccountOptions';
import { addJarEntry, jarByAccount, listJars } from '@/features/jars/data/jars';
import { planJar } from '@/features/jars/logic/jars';
import { AmountInput, Chip, DateInput, Input, Notice, SaveBar, Screen, Segmented, Select, Text } from '@/ui';

export default function JarEntryScreen() {
  const params = useLocalSearchParams<{ jarId: string; type?: string }>();
  const jarId = toId(params.jarId)!;
  const { t, today, money, currency } = useApp();
  const jar = useDb((db) => listJars(db, true).find((j) => j.id === jarId), [jarId]);
  const held = useDb((db) => new Map(jarByAccount(db, jarId).map((r) => [r.accountId, r.saved])), [jarId]);
  const { accounts, options, defaultId } = useAccountOptions();
  const [type, setType] = useState<'deposit' | 'withdrawal'>(params.type === 'withdrawal' ? 'withdrawal' : 'deposit');
  const [chosen, setAccount] = useState<number | undefined>();
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState(today);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const list = type === 'deposit'
    ? options.map((o) => { const a = accounts.find((x) => x.id === o.value)!; return { ...o, note: t('freeAmount', { amount: money(a.balance - a.inJars) }) }; })
    : options.filter((o) => (held.get(o.value) ?? 0) > 0).map((o) => ({ ...o, note: t('heldForJar', { amount: money(held.get(o.value)!) }) }));
  // Starts with the account that already holds most of this jar.
  const main = [...held].sort((a, b) => b[1] - a[1])[0]?.[0];
  const accountId = [chosen, main, defaultId].find((id) => list.some((o) => o.value === id)) ?? list[0]?.value;
  const account = accounts.find((a) => a.id === accountId);
  const minor = parseAmount(amount, currency.exponent);
  const tooMuch = type === 'deposit' && minor !== null && account !== undefined && minor > account.balance - account.inJars;
  const suggested = jar && type === 'deposit' ? planJar(jar.saved, jar.targetMinor, jar.deadline, today).monthly : null;

  const save = () => {
    if (!minor) return setError(t('invalidAmount'));
    if (!accountId) return setError(t('chooseAccount'));
    if (write((db) => addJarEntry(db, { jarId, accountId, type, amountMinor: minor, date: day, note })).ok) { haptic('success'); back(); }
  };
  return (
    <Screen title={jar?.name ?? ''} footer={<SaveBar label={t(type === 'deposit' ? 'putAside' : 'takeOut')} onSave={save} />}>
      <Segmented value={type} onChange={(v) => { setType(v); setError(null); }} options={[{ value: 'deposit', label: t('putAside') }, { value: 'withdrawal', label: t('takeOut') }]} />
      <Text tone="muted">{t(type === 'deposit' ? 'depositHelp' : 'withdrawHelp')}</Text>
      <AmountInput label={t('amount')} value={amount} onChangeText={(v) => { setAmount(v); setError(null); }} error={error} placeholder="0" autoFocus />
      {suggested !== null && (
        <View style={{ flexDirection: 'row' }}>
          <Chip icon="auto-fix" label={t('useSuggested', { amount: money(suggested) })} onPress={() => setAmount(minorToPlain(suggested, currency.exponent))} />
        </View>
      )}
      <Select label={t('heldIn')} value={accountId} options={list} onChange={setAccount} />
      {tooMuch && <Notice>{t('depositOverFree')}</Notice>}
      <DateInput label={t('date')} value={day} onChange={(d) => d && setDay(d)} max={today} />
      <Input label={t('note')} value={note} onChangeText={setNote} maxLength={200} />
    </Screen>
  );
}
