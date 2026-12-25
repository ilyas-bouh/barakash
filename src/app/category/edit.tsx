import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { confirm, haptic, useApp, write } from '@/core/app';
import { requestNotifications } from '@/core/effects';
import { minorToPlain, parseAmount } from '@/core/money/money';
import { back, toId } from '@/core/routes';
import { useDb } from '@/core/store';
import { loadBudget, saveEnvelope } from '@/features/budget/data/budget';
import { listCategories, removeCategory, saveCategory } from '@/features/transactions/data/categories';
import { AmountInput, Card, ColorPicker, IconPicker, Input, SaveBar, Screen, SWATCHES, Toggle } from '@/ui';

export default function EditCategory() {
  const params = useLocalSearchParams<{ id?: string; kind?: string }>();
  const id = toId(params.id);
  const { t, today, currency, settings, categoryName } = useApp();
  const row = useDb((db) => listCategories(db, true).find((c) => c.id === id), [id]);
  const envelope = useDb((db) => (id ? loadBudget(db, today).envelopes.get(id) : undefined), [id, today]);
  const kind = row?.kind ?? (params.kind === 'income' ? 'income' : 'expense');
  const initialName = row ? categoryName(row) : '';
  const [name, setName] = useState(initialName);
  const [icon, setIcon] = useState(row?.icon ?? 'shopping-outline');
  const [color, setColor] = useState<string>(row?.color ?? SWATCHES[1]);
  const [limit, setLimit] = useState(envelope?.baseLimit != null ? minorToPlain(envelope.baseLimit, currency.exponent) : '');
  const [rollover, setRollover] = useState(envelope?.rollover ?? false);
  const [errors, setErrors] = useState<{ name?: string; limit?: string }>({});

  const save = () => {
    const parsed = limit.trim() === '' ? null : parseAmount(limit, currency.exponent);
    const badLimit = limit.trim() !== '' && !parsed;
    const found = { name: name.trim() ? undefined : t('required'), limit: badLimit ? t('invalidAmount') : undefined };
    setErrors(found);
    if (found.name || found.limit) return;
    const renamed = name.trim() !== initialName;
    const result = write((db) => db.transaction((tx) => {
      const saved = saveCategory(tx, { kind, name: renamed || !row ? name.trim() : row.name, builtIn: renamed || !row ? null : row.builtIn, icon, color }, id);
      const changed = parsed !== (envelope?.baseLimit ?? null) || rollover !== (envelope?.rollover ?? false);
      if (kind === 'expense' && changed) saveEnvelope(tx, saved, parsed, rollover, today);
    }));
    if (!result.ok) return;
    haptic('success');
    if (parsed && settings.alertsEnabled) requestNotifications().catch(() => undefined);
    back();
  };
  const remove = () => confirm(t, 'deleteCategory', 'deleteCategoryBody', 'delete', () => {
    if (write((db) => removeCategory(db, id!)).ok) back();
  });

  return (
    <Screen title={id ? t('editCategory') : t('newCategory')} footer={<SaveBar onSave={save} onDelete={id && !row?.archived ? remove : undefined} />}>
      <Input label={t('name')} value={name} onChangeText={setName} error={errors.name} placeholder={t('categoryNameHint')} maxLength={40} />
      {kind === 'expense' && (
        <>
          <AmountInput label={t('monthlyLimit')} value={limit} onChangeText={setLimit} error={errors.limit} hint={t('monthlyLimitHint', { percent: settings.alertThresholds.split(',')[0] })} placeholder={t('noLimit')} />
          <Card padded={false}><Toggle label={t('rollover')} note={t('rolloverNote')} value={rollover} onChange={setRollover} /></Card>
        </>
      )}
      <IconPicker label={t('icon')} value={icon} color={color} onChange={setIcon} />
      <ColorPicker label={t('color')} value={color} onChange={setColor} />
    </Screen>
  );
}
