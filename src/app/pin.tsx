import { useState } from 'react';
import { View } from 'react-native';
import { haptic, useApp, write } from '@/core/app';
import { back } from '@/core/routes';
import { showToast } from '@/core/store';
import { PinPad } from '@/features/security/components/PinPad';
import { PIN_LENGTH, savePin } from '@/features/security/data/pin';
import { updateSettings } from '@/features/settings/data/settings';
import { Notice, Screen, Text } from '@/ui';

export default function SetPin() {
  const { t } = useApp();
  const [first, setFirst] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [mismatch, setMismatch] = useState(false);
  const change = async (value: string) => {
    setPin(value);
    setMismatch(false);
    if (value.length < PIN_LENGTH) return;
    setPin('');
    if (first === null) return setFirst(value);
    if (first !== value) { haptic('warning'); setFirst(null); return setMismatch(true); }
    await savePin(value);
    if (write((db) => updateSettings(db, { pinLock: true })).ok) { haptic('success'); showToast(t('pinSaved')); back(); }
  };
  return (
    <Screen title={t('setPin')}>
      <View style={{ alignItems: 'center', gap: 24, paddingTop: 12 }}>
        <Text variant="heading" center tone={mismatch ? 'danger' : 'ink'} accessibilityLiveRegion="polite">{t(mismatch ? 'pinMismatch' : first === null ? 'choosePin' : 'repeatPin')}</Text>
        <PinPad value={pin} onChange={change} />
      </View>
      <Notice>{t('pinForgotNote')}</Notice>
    </Screen>
  );
}
