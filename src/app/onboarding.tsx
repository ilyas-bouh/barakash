import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic, useApp, write } from '@/core/app';
import type { Account } from '@/core/db/schema';
import { CURRENCIES, parseAmount } from '@/core/money/money';
import { saveAccount } from '@/features/accounts/data/accounts';
import { ensurePeriod } from '@/features/budget/data/budget';
import { askFingerprint, biometricSupport } from '@/features/security/data/biometrics';
import { changeLanguage } from '@/features/settings/data/language';
import { updateSettings } from '@/features/settings/data/settings';
import { AmountInput, Button, Card, HeroGradient, Input, Segmented, Select, SheetScreen, space, SWATCHES, Text, Toggle, useColors, Tile } from '@/ui';

const ICON: Record<Account['type'], string> = { cash: 'cash', bank: 'bank-outline', savings: 'piggy-bank-outline' };

export default function Onboarding() {
  const { t, settings, today, currency } = useApp();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<0 | 1>(0);
  const [name, setName] = useState('');
  const [type, setType] = useState<Account['type']>('bank');
  const [balance, setBalance] = useState('');
  const [error, setError] = useState<string | null>(null);

  const toggleFingerprint = async (on: boolean) => {
    if (!on) { write((db) => updateSettings(db, { fingerprintLock: false })); return; }
    if ((await biometricSupport()) !== 'ready') { setError(t('fingerprintNotEnrolled')); return; }
    if (await askFingerprint(t('confirmFingerprint'), t('cancel'), false)) write((db) => updateSettings(db, { fingerprintLock: true }));
  };
  const finish = (withAccount: boolean) => {
    const openingMinor = balance.trim() === '' ? 0 : parseAmount(balance, currency.exponent);
    if (withAccount && openingMinor === null) return setError(t('invalidAmount'));
    const result = write((db) => db.transaction((tx) => {
      if (withAccount) saveAccount(tx, { name: name.trim() || t(type), type, icon: ICON[type], color: SWATCHES[2], openingMinor: openingMinor!, openingDate: today, inBudget: type !== 'savings' });
      updateSettings(tx, { onboarded: true });
      ensurePeriod(tx, today);
    }));
    if (result.ok) haptic('success');
  };
  return (
    <View style={{ flex: 1, backgroundColor: colors.hero[1] }}>
      <HeroGradient surgeKey={String(step)} active />
      <View style={{ flexDirection: 'row', gap: space.md, padding: space.xl, paddingTop: insets.top + space.xl }}>
        <Tile icon="home-outline" color="#2F8F6B" size={64} />
        <Tile icon="airplane" color="#4C7FD0" size={64} />
        <Tile icon="star-crescent" color="#B7860B" size={64} />
      </View>
      <SheetScreen clear>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, padding: space.lg, paddingTop: space.xl, paddingBottom: insets.bottom + space.xl, gap: space.xl }}>
      {step === 0 ? (
        <>
          <View style={{ gap: space.sm }}>
            <Text variant="title" accessibilityRole="header">{t('welcomeTitle')}</Text>
            <Text tone="muted">{t('welcomeBody')}</Text>
          </View>
          <Segmented value={settings.language} onChange={(l) => { if (l !== settings.language) changeLanguage(l); }} options={[{ value: 'en', label: 'English' }, { value: 'fr', label: 'Fran\u00e7ais' }, { value: 'ar', label: 'العربية' }]} />
          <Select label={t('currency')} value={settings.currency} options={CURRENCIES.map((c) => ({ value: c.code, label: c.code }))} onChange={(code) => write((db) => updateSettings(db, { currency: code }))} />
          <Select label={t('monthStartDay')} value={settings.monthStartDay} options={Array.from({ length: 28 }, (_, i) => ({ value: i + 1, label: String(i + 1) }))} onChange={(monthStartDay) => write((db) => updateSettings(db, { monthStartDay }))} hint={t('monthStartDayHint')} />
          <Card padded={false}><Toggle label={t('fingerprintLock')} note={t('fingerprintLockNote')} value={settings.fingerprintLock} onChange={toggleFingerprint} /></Card>
          {error && <Text variant="label" tone="danger">{error}</Text>}
          <View style={{ flex: 1 }} />
          <Button label={t('continue')} onPress={() => { setError(null); setStep(1); }} />
        </>
      ) : (
        <>
          <View style={{ gap: space.sm }}>
            <Text variant="title" accessibilityRole="header">{t('firstAccount')}</Text>
            <Text tone="muted">{t('firstAccountBody')}</Text>
          </View>
          <Segmented value={type} onChange={setType} options={[{ value: 'cash', label: t('cash') }, { value: 'bank', label: t('bank') }, { value: 'savings', label: t('savings') }]} />
          <Input label={t('name')} value={name} onChangeText={setName} placeholder={t(type)} maxLength={40} />
          <AmountInput label={t('currentBalance')} value={balance} onChangeText={(v) => { setBalance(v); setError(null); }} error={error} placeholder="0" />
          <View style={{ flex: 1 }} />
          <View style={{ gap: space.sm }}>
            <Button label={t('start')} onPress={() => finish(true)} />
            <Button kind="plain" label={t('skipForNow')} onPress={() => finish(false)} />
          </View>
        </>
      )}
      </ScrollView>
      </SheetScreen>
    </View>
  );
}
