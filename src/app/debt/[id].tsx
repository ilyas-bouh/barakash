import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { confirm, haptic, useApp, write } from '@/core/app';
import { minorToPlain, parseAmount, percentOf } from '@/core/money/money';
import { go, toId } from '@/core/routes';
import { useDb } from '@/core/store';
import { useAccountOptions } from '@/features/accounts/components/useAccountOptions';
import { addDebtPayment, debtHistory, deleteDebtPayment, listDebts } from '@/features/debts/data/debts';
import { AmountInput, Bar, Button, Card, DateInput, Empty, IconButton, Line, List, Money, Notice, Row, Screen, Section, Select, Sheet, space, Text } from '@/ui';

export default function DebtDetail() {
  const id = toId(useLocalSearchParams<{ id: string }>().id);
  const { t, today, money, date, currency } = useApp();
  const debt = useDb((db) => listDebts(db).find((d) => d.id === id), [id]);
  const payments = useDb((db) => (id ? debtHistory(db, id) : []), [id]);
  const { options: accounts, defaultId } = useAccountOptions();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState(today);
  const [chosen, setAccount] = useState<number | undefined>();
  const accountId = chosen ?? defaultId ?? 0;
  const [error, setError] = useState<string | null>(null);
  if (!debt) return <Screen title=""><Empty icon="handshake-outline" title={t('notFound')} body={t('notFoundBody')} /></Screen>;
  const mine = debt.direction === 'owed_to_me';
  const settled = debt.remaining <= 0;
  const submit = () => {
    const amountMinor = parseAmount(amount, currency.exponent);
    if (!amountMinor) return setError(t('invalidAmount'));
    if (amountMinor > debt.remaining) return setError(t('errDebtTooMuch'));
    if (write((db) => addDebtPayment(db, { debtId: debt.id, amountMinor, date: day, accountId: accountId || null })).ok) { haptic('success'); setOpen(false); }
  };
  return (
    <Screen title={debt.person} right={() => <IconButton icon="pencil-outline" label={t('edit')} onPress={() => go('/debt/edit', { id })} />}>
      <Card>
        <Text variant="label" tone="muted">{t(settled ? 'settled' : mine ? 'stillOwedToMe' : 'stillIOwe')}</Text>
        <Money minor={settled ? debt.amountMinor : debt.remaining} variant="hero" />
        <Bar value={debt.paid / debt.amountMinor} height={12} />
        <Line label={t('paidBack')} value={`${money(debt.paid)} (${percentOf(debt.paid, debt.amountMinor)}%)`} />
        <Line label={t('total')} value={money(debt.amountMinor)} />
        <Line label={t('date')} value={date(debt.date)} />
        {debt.dueDate && <Line label={t('dueDate')} value={date(debt.dueDate)} tone={!settled && debt.dueDate < today ? 'danger' : 'ink'} />}
        {debt.note ? <Text tone="muted">{debt.note}</Text> : null}
      </Card>
      {mine && !debt.recoverable && <Notice tone="primary">{t('notRecoverableInfo')}</Notice>}
      {!settled && <Button label={t('recordPayment')} onPress={() => { setAmount(minorToPlain(debt.remaining, currency.exponent)); setError(null); setOpen(true); }} />}
      <Section title={t('payments')}>
        {payments.length ? (
          <List>
            {payments.map((p) => (
              <Row key={p.id} icon="cash-check" title={money(p.amountMinor)} subtitle={date(p.date)} trailing={<IconButton icon="trash-can-outline" tone="muted" label={t('delete')} onPress={() => confirm(t, 'deletePayment', 'deletePaymentBody', 'delete', () => { write((db) => deleteDebtPayment(db, p.id)); })} />} />
            ))}
          </List>
        ) : <Empty icon="cash-clock" title={t('noPayments')} body={t('noPaymentsBody')} />}
      </Section>
      <Sheet form visible={open} title={t('recordPayment')} onClose={() => setOpen(false)}>
        <View style={{ padding: space.lg, gap: space.lg }}>
          <AmountInput label={t('amount')} value={amount} onChangeText={(v) => { setAmount(v); setError(null); }} error={error} />
          <DateInput label={t('date')} value={day} onChange={(d) => d && setDay(d)} max={today} min={debt.date} />
          <Select label={t(mine ? 'receivedIn' : 'paidFrom')} value={accountId} options={[{ value: 0, label: t('noAccount') }, ...accounts]} onChange={setAccount} />
          <Button label={t('save')} onPress={submit} />
        </View>
      </Sheet>
    </Screen>
  );
}
