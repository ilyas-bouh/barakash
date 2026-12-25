import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { confirm, haptic, useApp, write } from '@/core/app';
import type { Account } from '@/core/db/schema';
import { minorToPlain, parseAmount } from '@/core/money/money';
import { back, returnTo, toId } from '@/core/routes';
import { useDb } from '@/core/store';
import { deleteAccount, listAccounts, saveAccount } from '@/features/accounts/data/accounts';
import { AssetForm } from '@/features/assets/components/AssetForm';
import { AmountInput, Card, ColorPicker, DateInput, IconPicker, Input, SaveBar, Screen, Segmented, Select, SWATCHES, Toggle } from '@/ui';

const ICONS: Record<Account['type'], string> = { cash: 'cash', bank: 'bank-outline', savings: 'piggy-bank-outline' };

export default function EditAccount() {
  const id = toId(useLocalSearchParams<{ id?: string }>().id);
  const { t, today, currency } = useApp();
  const row = useDb((db) => listAccounts(db, today).find((a) => a.id === id), [id, today]);
  const [name, setName] = useState(row?.name ?? '');
  const [type, setType] = useState<Account['type']>(row?.type ?? 'bank');
  const [icon, setIcon] = useState(row?.icon ?? ICONS.bank);
  const [color, setColor] = useState<string>(row?.color ?? SWATCHES[2]);
  const [negative, setNegative] = useState((row?.openingMinor ?? 0) < 0);
  const [opening, setOpening] = useState(row ? minorToPlain(Math.abs(row.openingMinor), currency.exponent) : '');
  const [openingDate, setOpeningDate] = useState(row?.openingDate ?? today);
  const [inBudget, setInBudget] = useState(row?.inBudget ?? true);
  const [errors, setErrors] = useState<{ name?: string; opening?: string }>({});
  const [holding, setHolding] = useState<'money' | 'gold' | 'silver' | 'crypto'>('money');

  const changeType = (next: Account['type']) => {
    if (icon === ICONS[type]) setIcon(ICONS[next]);
    if (!row) setInBudget(next !== 'savings');
    setType(next);
  };
  const save = () => {
    const amount = opening.trim() === '' ? 0 : parseAmount(opening, currency.exponent);
    const found = { name: name.trim() ? undefined : t('required'), opening: amount === null ? t('invalidAmount') : undefined };
    setErrors(found);
    if (found.name || found.opening) return;
    const result = write((db) => saveAccount(db, { name: name.trim(), type, icon, color, openingMinor: negative ? -amount! : amount!, openingDate, inBudget }, id));
    if (result.ok) { haptic('success'); back(); }
  };
  const remove = () => confirm(t, 'deleteAccount', 'deleteAccountBody', 'delete', () => {
    if (write((db) => deleteAccount(db, id!)).ok) returnTo('/wealth');
  });

  const tabs = <Segmented value={type} onChange={changeType} options={[{ value: 'cash', label: t('cash') }, { value: 'bank', label: t('bank') }, { value: 'savings', label: t('savings') }]} />;
  // Gold, silver and crypto are saved as assets, so their own form takes over below the choice.
  const picker = !row && type === 'savings' && (
    <Select
      label={t('savingsIn')}
      value={holding}
      onChange={setHolding}
      options={[
        { value: 'money', label: t('money'), icon: 'cash' },
        { value: 'gold', label: t('gold'), icon: 'gold' },
        { value: 'silver', label: t('silver'), icon: 'circle-multiple-outline' },
        { value: 'crypto', label: t('crypto'), icon: 'bitcoin' },
      ]}
    />
  );
  if (picker && holding !== 'money') return <AssetForm key={holding} start={holding} header={<>{tabs}{picker}</>} />;

  return (
    <Screen title={id ? t('editAccount') : t('addAccount')} footer={<SaveBar onSave={save} onDelete={id ? remove : undefined} />}>
      {tabs}
      {picker}
      <Input label={t('name')} value={name} onChangeText={setName} error={errors.name} placeholder={t('accountNameHint')} maxLength={40} />
      <AmountInput label={t('openingBalance')} value={opening} onChangeText={setOpening} error={errors.opening} hint={t('openingBalanceHint')} placeholder="0" />
      <DateInput label={t('openingDate')} value={openingDate} onChange={(d) => d && setOpeningDate(d)} max={today} />
      <Card padded={false}>
        <Toggle label={t('overdrawn')} note={t('overdrawnNote')} value={negative} onChange={setNegative} />
        <Toggle label={t('inBudget')} note={t('inBudgetNote')} value={inBudget} onChange={setInBudget} />
      </Card>
      <IconPicker label={t('icon')} value={icon} color={color} onChange={setIcon} />
      <ColorPicker label={t('color')} value={color} onChange={setColor} />
    </Screen>
  );
}
