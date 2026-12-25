import { reloadAppAsync } from 'expo';
import { getLocales } from 'expo-localization';
import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { translate } from '@/core/i18n/translate';

/** Works without the database, fonts or theme, because any of them may be what failed. */
const Failure = ({ onRetry }: { onRetry: () => void }) => {
  const code = getLocales()[0]?.languageCode;
  const language = code === 'fr' || code === 'ar' ? code : 'en';
  useEffect(() => { SplashScreen.hideAsync().catch(() => undefined); }, []);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16, backgroundColor: '#F8DCCC' }}>
      <Text style={{ fontSize: 22, fontWeight: '600', color: '#0C0A0C', textAlign: 'center' }}>{translate(language, 'errorTitle')}</Text>
      <Text style={{ fontSize: 16, color: '#45344A', textAlign: 'center' }}>{translate(language, 'startupError')}</Text>
      <Pressable accessibilityRole="button" onPress={onRetry} style={{ backgroundColor: '#33263A', borderRadius: 24, paddingHorizontal: 24, minHeight: 48, justifyContent: 'center' }}>
        <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '600' }}>{translate(language, 'tryAgain')}</Text>
      </Pressable>
    </View>
  );
};

export const StartupError = () => <Failure onRetry={() => { reloadAppAsync().catch(() => undefined); }} />;

export const ErrorBoundary = ({ retry }: ErrorBoundaryProps) => <Failure onRetry={() => { retry(); }} />;
