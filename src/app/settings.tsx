import { useState } from 'react';
import { Alert, View } from 'react-native';
import { confirm, haptic, useApp, write } from '@/core/app';
import type { Settings as SettingsRow } from '@/core/db/schema';
import { requestNotifications } from '@/core/effects';
import { go } from '@/core/routes';
import { showToast, useDb, useUi } from '@/core/store';
import { deleteAllData } from '@/features/backup/data/backup';
import { applyStartDay } from '@/features/budget/data/budget';
import { parseThresholds } from '@/features/budget/logic/alerts';
import { askFingerprint, biometricSupport } from '@/features/security/data/biometrics';
import { removePin } from '@/features/security/data/pin';
import { changeCurrency, currencyChoices } from '@/features/settings/data/currency';
import { changeLanguage } from '@/features/settings/data/language';
import { updateSettings } from '@/features/settings/data/settings';
import { Button, Card, Input, List, Notice, Row, Screen, Section, Segmented, Select, Sheet, space, Text, Toggle } from '@/ui';

export default function Settings() {
  const { t, settings, today } = useApp();
  const { started, choices } = useDb(currencyChoices);
  const [thresholds, setThresholds] = useState(settings.alertThresholds.replace(/,/g, ', '));
  const [thresholdError, setThresholdError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState('');
  const set = (patch: Partial<Omit<SettingsRow, 'id'>>) => write((db) => updateSettings(db, patch)).ok;

  const saveThresholds = () => {
    const parsed = parseThresholds(thresholds);
    if (!parsed) return setThresholdError(t('invalidThresholds'));
    setThresholdError(null);
    setThresholds(parsed.join(', '));
    if (parsed.join(',') !== settings.alertThresholds && set({ alertThresholds: parsed.join(',') })) showToast(t('saved'));
  };
  const toggleAlerts = async (on: boolean) => {
    set({ alertsEnabled: on });
    if (on && !(await requestNotifications())) showToast(t('notificationsBlocked'), { tone: 'attention' });
  };
  const toggleFingerprint = async (on: boolean) => {
    if (on) {
      const support = await biometricSupport();
      if (support !== 'ready') return Alert.alert(t('fingerprintLock'), t(support === 'notEnrolled' ? 'fingerprintNotEnrolled' : 'fingerprintUnavailable'));
    }
    // Asked both ways, so nobody else can switch the lock off.
    if (await askFingerprint(t('confirmFingerprint'), t('cancel'), settings.pinLock)) { set({ fingerprintLock: on }); haptic('success'); }
  };
  const chooseCurrency = (code: string) => {
    if (code === settings.currency) return;
    const apply = () => { write((db) => changeCurrency(db, code)); };
    if (started) confirm(t, 'changeCurrency', 'changeCurrencyBody', 'change', apply);
    else apply();
  };
  const word = t('deleteWord');
  const wipe = async () => {
    await removePin().catch(() => undefined);
    const { language } = settings;
    if (write((db) => db.transaction((tx) => { deleteAllData(tx); updateSettings(tx, { language }); })).ok) { setDeleting(false); useUi.setState({ locked: false }); }
  };
  return (
    <Screen title={t('settings')}>
      <Section title={t('general')}>
        <Select label={t('language')} value={settings.language} options={[{ value: 'en', label: 'English' }, { value: 'fr', label: 'Fran\u00e7ais' }, { value: 'ar', label: 'العربية' }]} onChange={(l) => { if (l !== settings.language) changeLanguage(l); }} hint={t('languageHint')} />
        <Select label={t('currency')} value={settings.currency} options={choices.map((c) => ({ value: c.code, label: c.code }))} onChange={chooseCurrency} hint={started ? t('currencyHint') : undefined} />
        <Select
          label={t('monthStartDay')} value={settings.monthStartDay} options={Array.from({ length: 28 }, (_, i) => ({ value: i + 1, label: String(i + 1) }))}
          onChange={(monthStartDay) => write((db) => { updateSettings(db, { monthStartDay }); applyStartDay(db, today); })} hint={t('monthStartDayHint')}
        />
        <Text variant="label">{t('theme')}</Text>
        <Segmented value={settings.theme} onChange={(theme) => set({ theme })} options={[{ value: 'system', label: t('themeSystem') }, { value: 'light', label: t('themeLight') }, { value: 'dark', label: t('themeDark') }]} />
        <Card padded={false}><Toggle label={t('haptics')} value={settings.hapticsEnabled} onChange={(hapticsEnabled) => set({ hapticsEnabled })} /></Card>
      </Section>

      <Section title={t('budgetAlerts')}>
        <Card padded={false}><Toggle label={t('notifyMe')} note={t('notifyMeNote')} value={settings.alertsEnabled} onChange={toggleAlerts} /></Card>
        {settings.alertsEnabled && <Input label={t('alertAt')} value={thresholds} onChangeText={setThresholds} onBlur={saveThresholds} onSubmitEditing={saveThresholds} suffix="%" error={thresholdError} hint={t('alertAtHint')} />}
      </Section>

      <Section title={t('appLock')}>
        <Card padded={false}>
          <Toggle label={t('fingerprintLock')} note={t('fingerprintLockNote')} value={settings.fingerprintLock} onChange={toggleFingerprint} />
          <Toggle label={t('pinLock')} note={t('pinLockNote')} value={settings.pinLock} onChange={(on) => { if (on) go('/pin'); else confirm(t, 'removePin', 'removePinBody', 'remove', () => { removePin().then(() => set({ pinLock: false })).catch(console.error); }); }} />
        </Card>
        {(settings.fingerprintLock || settings.pinLock) && (
          <Select label={t('lockAfter')} value={settings.autoLockSeconds} options={[{ value: 0, label: t('immediately') }, { value: 30, label: t('seconds30') }, { value: 60, label: t('minute1') }, { value: 300, label: t('minutes5') }]} onChange={(autoLockSeconds) => set({ autoLockSeconds })} />
        )}
      </Section>

      <Section title={t('yourData')}>
        <List>
          {[
            <Row key="b" icon="backup-restore" title={t('backup')} chevron onPress={() => go('/backup')} />,
            <Row key="e" icon="export-variant" title={t('export')} chevron onPress={() => go('/export')} />,
          ]}
        </List>
        <Button kind="danger" icon="trash-can-outline" label={t('deleteAll')} onPress={() => { setTyped(''); setDeleting(true); }} />
      </Section>
      <Text variant="caption" tone="muted" center>{t('privacyNote')}</Text>

      <Sheet form visible={deleting} title={t('deleteAll')} onClose={() => setDeleting(false)}>
        <View style={{ padding: space.lg, gap: space.lg }}>
          <Notice tone="danger">{t('deleteAllBody')}</Notice>
          <Input label={t('typeToConfirm', { word })} value={typed} onChangeText={setTyped} autoCapitalize="none" autoCorrect={false} />
          <Button kind="danger" label={t('deleteAll')} disabled={typed.trim().toLocaleLowerCase() !== word.toLocaleLowerCase()} onPress={wipe} />
        </View>
      </Sheet>
    </Screen>
  );
}
