import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, View } from 'react-native';
import { useSettings, useT } from '@/core/app';
import { useUi } from '@/core/store';
import { Button, HeroGradient, Icon, Text, useColors } from '@/ui';
import { askFingerprint, authState } from '../data/biometrics';
import { PIN_LENGTH, verifyPin } from '../data/pin';
import { PinPad } from './PinPad';

/** Locks the app after it was in the background for longer than the chosen delay. */
export const useAutoLock = () => {
  const { fingerprintLock, pinLock, autoLockSeconds } = useSettings();
  const enabled = fingerprintLock || pinLock;
  const leftAt = useRef<number | null>(null);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background' && !authState.prompting) leftAt.current = Date.now();
      if (state === 'active' && leftAt.current !== null) {
        if (enabled && Date.now() - leftAt.current >= autoLockSeconds * 1000) useUi.setState({ locked: true });
        leftAt.current = null;
      }
    });
    return () => subscription.remove();
  }, [enabled, autoLockSeconds]);
};

/** Covers the whole app while it is locked. */
export const LockScreen = () => {
  const { fingerprintLock, pinLock } = useSettings();
  const t = useT();
  const colors = useColors();
  const [pin, setPin] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const unlock = () => useUi.setState({ locked: false });

  const fingerprint = useCallback(async () => {
    if (await askFingerprint(t('unlockPrompt'), t(pinLock ? 'usePin' : 'cancel'), pinLock)) unlock();
  }, [t, pinLock]);

  useEffect(() => {
    if (!fingerprintLock) return;
    const timer = setTimeout(fingerprint, 250);
    return () => clearTimeout(timer);
  }, [fingerprintLock, fingerprint]);

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => { BackHandler.exitApp(); return true; });
    return () => back.remove();
  }, []);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const onPin = async (value: string) => {
    setPin(value);
    setMessage(null);
    if (value.length < PIN_LENGTH) return;
    const result = await verifyPin(value);
    if (result.ok) return unlock();
    setPin('');
    setWait(result.waitSeconds);
    setMessage(t('pinWrong'));
  };

  return (
    <View accessibilityViewIsModal style={{ position: 'absolute', inset: 0, backgroundColor: colors.hero[1], alignItems: 'center', justifyContent: 'center', gap: 24, padding: 24 }}>
      <HeroGradient surgeKey="lock" active />
      <Icon name="lock-outline" size={40} />
      <Text variant="title" center>{t('locked')}</Text>
      {pinLock ? (
        <>
          <Text tone={message ? 'danger' : 'heroMuted'} center accessibilityLiveRegion="polite">
            {wait > 0 ? t('pinWait', { n: wait }) : (message ?? t('enterPin'))}
          </Text>
          <PinPad value={pin} onChange={onPin} disabled={wait > 0} onFingerprint={fingerprintLock ? fingerprint : undefined} />
        </>
      ) : (
        <Button icon="fingerprint" label={t('unlock')} onPress={fingerprint} />
      )}
    </View>
  );
};
