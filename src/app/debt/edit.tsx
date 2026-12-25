import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { confirm, haptic, useApp, write } from '@/core/app';
import type { Debt } from '@/core/db/schema';
import { minorToPlain, parseAmount } from '@/core/money/money';
import { requestNotifications } from '@/core/effects';
import { back, returnTo, toId } from '@/core/routes';
import { useDb } from '@/core/store';
import { useAccountOptions } from '@/features/accounts/components/useAccountOptions';
import { debtOpening, deleteDebt, listDebts, saveDebt } from '@/features/debts/data/debts';
import { AmountInput, Card, DateInput, Input, SaveBar, Screen, Segmented, Select, Toggle } from '@/ui';

export default function EditDebt() {
  const params = useLocalSearchParams<{ id?: string; direction?: string }>();
  const id = toId(params.id);
  const { t, today, currency } = useApp();
  const row = useDb((db) => listDebts(db).find((d) => d.id === id), [id]);
  const opening = useDb((db) => (id ? debtOpening(db, id) : undefined), [id]);
  const { options: accounts } = useAccountOptions(opening?.accountId);
  const [direction, setDirection] = useState<Debt['direction']>(row?.direction ?? (params.direction === 'i_owe' ? 'i_owe' : 'owed_to_me'));
  const [person, setPerson] = useState(row?.person ?? '');
  const [amount, setAmount] = useState(row ? minorToPlain(row.amountMinor, currency.exponent) : '');
  const [day, setDay] = useState(row?.date ?? today);
  const [dueDate, setDueDate] = useState(row?.dueDate ?? null);
  const [recoverable, setRecoverable] = useState(row?.recoverable ?? true);
  const [remind, setRemind] = useState(row?.remind ?? true);
  const [accountId, setAccountId] = useState<number>(opening?.accountId ?? 0);
  const [note, setNote] = useState(row?.note ?? '');
  const [errors, setErrors] = useState<{ person?: string; amount?: string }>({});
  const mine = direction === 'owed_to_me';

  const save = () => {
    const amountMinor = parseAmount(amount, currency.exponent);
    const found = { person: person.trim() ? undefined : t('required'), amount: amountMinor ? undefined : t('invalidAmount') };
    setErrors(found);
    if (found.person || found.amount) return;
    const result = write((db) => saveDebt(db, { direction, person: person.trim(), amountMinor: amountMinor!, date: day, dueDate, recoverable, remind, note: note.trim() }, accountId || null, id));
    if (!result.ok) return;
    haptic('success');
    if (dueDate && remind) requestNotifications().catch(() => undefined);
    back();
  };
  const remove = () => confirm(t, 'deleteDebt', 'deleteDebtBody', 'delete', () => {
    if (write((db) => deleteDebt(db, id!)).ok) returnTo('/wealth');
  });
  return (
    <Screen title={t(id ? 'editDebt' : 'addDebt')} footer={<SaveBar onSave={save} onDelete={id ? remove : undefined} />}>
      {!id && <Segmented value={direction} onChange={setDirection} options={[{ value: 'owed_to_me', label: t('owedToMe') }, { value: 'i_owe', label: t('iOwe') }]} />}
      <Input label={t(mine ? 'whoOwesMe' : 'whoIOwe')} value={person} onChangeText={setPerson} error={errors.person} maxLength={60} />
      <AmountInput label={t('amount')} value={amount} onChangeText={setAmount} error={errors.amount} placeholder="0" />
      <DateInput label={t('date')} value={day} onChange={(d) => d && setDay(d)} max={today} />
      <DateInput label={t('dueDate')} value={dueDate} onChange={setDueDate} optional min={day} hint={mine ? undefined : t('dueDateZakatHint')} />
      <Select label={t(mine ? 'lentFrom' : 'receivedIn')} value={accountId} options={[{ value: 0, label: t('noAccount'), note: t('debtNoAccountNote') }, ...accounts]} onChange={setAccountId} />
      <Card padded={false}>
        {mine && <Toggle label={t('recoverable')} note={t('recoverableNote')} value={recoverable} onChange={setRecoverable} />}
        <Toggle label={t('remindMe')} note={t('remindDebtNote')} value={remind} onChange={setRemind} disabled={!dueDate} />
      </Card>
      <Input label={t('note')} value={note} onChangeText={setNote} maxLength={200} />
    </Screen>
  );
}
