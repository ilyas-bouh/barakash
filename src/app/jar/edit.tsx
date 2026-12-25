import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { confirm, haptic, useApp, write } from '@/core/app';
import { minorToPlain, parseAmount } from '@/core/money/money';
import { requestNotifications } from '@/core/effects';
import { back, returnTo, toId } from '@/core/routes';
import { useDb } from '@/core/store';
import { deleteJar, listJars, saveJar } from '@/features/jars/data/jars';
import { planJar } from '@/features/jars/logic/jars';
import { AmountInput, ColorPicker, DateInput, IconPicker, Input, Notice, SaveBar, Screen, Select, SWATCHES } from '@/ui';

export default function EditJar() {
  const id = toId(useLocalSearchParams<{ id?: string }>().id);
  const { t, today, money, currency } = useApp();
  const row = useDb((db) => listJars(db, true).find((j) => j.id === id), [id]);
  const [name, setName] = useState(row?.name ?? '');
  const [target, setTarget] = useState(row ? minorToPlain(row.targetMinor, currency.exponent) : '');
  const [deadline, setDeadline] = useState(row?.deadline ?? null);
  const [reminderDay, setReminderDay] = useState<number>(row?.reminderDay ?? 0);
  const [icon, setIcon] = useState(row?.icon ?? 'star-crescent');
  const [color, setColor] = useState<string>(row?.color ?? SWATCHES[1]);
  const [errors, setErrors] = useState<{ name?: string; target?: string }>({});
  const targetMinor = parseAmount(target, currency.exponent);
  const plan = targetMinor ? planJar(row?.saved ?? 0, targetMinor, deadline, today) : null;

  const save = () => {
    const found = { name: name.trim() ? undefined : t('required'), target: targetMinor ? undefined : t('invalidAmount') };
    setErrors(found);
    if (found.name || found.target) return;
    const result = write((db) => saveJar(db, { name: name.trim(), targetMinor: targetMinor!, deadline, reminderDay: reminderDay || null, icon, color }, id));
    if (!result.ok) return;
    haptic('success');
    if (reminderDay) requestNotifications().catch(() => undefined);
    back();
  };
  const remove = () => confirm(t, 'deleteJar', 'deleteJarBody', 'delete', () => {
    if (write((db) => deleteJar(db, id!)).ok) returnTo('/budget');
  });
  return (
    <Screen title={t(id ? 'editJar' : 'addJar')} footer={<SaveBar onSave={save} onDelete={id ? remove : undefined} />}>
      <Input label={t('name')} value={name} onChangeText={setName} error={errors.name} placeholder={t('jarNameHint')} maxLength={40} />
      <AmountInput label={t('target')} value={target} onChangeText={setTarget} error={errors.target} placeholder="0" />
      <DateInput label={t('deadline')} value={deadline} onChange={setDeadline} optional min={today} hint={t('deadlineHint')} />
      {plan?.monthly != null && <Notice tone="primary" icon="calendar-check-outline">{t('jarPlan', { amount: money(plan.monthly), months: plan.monthsLeft! })}</Notice>}
      <Select
        label={t('savingReminder')}
        value={reminderDay}
        options={[{ value: 0, label: t('noReminder') }, ...[1, 5, 10, 15, 20, 25, 28].map((n) => ({ value: n, label: t('dayOfMonth', { n }) }))]}
        onChange={setReminderDay}
      />
      <IconPicker label={t('icon')} value={icon} color={color} onChange={setIcon} />
      <ColorPicker label={t('color')} value={color} onChange={setColor} />
    </Screen>
  );
}
