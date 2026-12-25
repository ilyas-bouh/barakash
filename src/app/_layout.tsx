import {
  InterTight_400Regular, InterTight_500Medium, InterTight_600SemiBold, InterTight_700Bold,
} from '@expo-google-fonts/inter-tight';
import {
  IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold,
} from '@expo-google-fonts/ibm-plex-sans-arabic';
import { reloadAppAsync } from 'expo';
import { useFonts } from 'expo-font';
import { getLocales } from 'expo-localization';
import * as Notifications from 'expo-notifications';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useMemo, useState } from 'react';
import { I18nManager, Platform, useColorScheme, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useSettings, useT, write } from '@/core/app';
import { db, prepareDatabase } from '@/core/db/client';
import { useUi } from '@/core/store';
import { today } from '@/core/dates/dates';
import { useToday } from '@/core/useToday';
import { setupNotifications } from '@/core/notifications/notify';
import { postDueRules } from '@/features/recurring/data/recurring';
import { LockScreen, useAutoLock } from '@/features/security/components/LockGate';
import { getSettings, updateSettings } from '@/features/settings/data/settings';
import { StartupError } from '@/features/settings/components/StartupError';
import { ToastHost } from '@/ui';
import { StackHeader } from '@/ui/Layout';
import { dark, light, ThemeContext } from '@/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

/** Every other screen. A screen missing here could be opened before onboarding, so a test checks the list. */
const SCREENS = [
  'account/[id]', 'account/edit', 'asset/[id]', 'asset/edit', 'backup', 'budget/assign', 'budget/move', 'category/edit',
  'category/index', 'debt/[id]', 'debt/edit', 'envelope/[id]', 'export', 'jar/[id]', 'jar/edit', 'jar/entry', 'pin', 'prices',
  'recurring/edit', 'recurring/index', 'settings', 'subscriptions', 'transactions', 'zakat/[id]', 'zakat/index', 'zakat/options',
  'zakat/review',
];

export default function RootLayout() {
  const [fontsReady, fontError] = useFonts({
    InterTight_400Regular, InterTight_500Medium, InterTight_600SemiBold, InterTight_700Bold,
    IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold,
  });
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    prepareDatabase()
      .then(async (firstRun) => {
        const device = getLocales()[0]?.languageCode;
        if (firstRun && (device === 'fr' || device === 'ar')) updateSettings(db, { language: device });
        const settings = getSettings(db);
        const rtl = settings.language === 'ar';
        const wrongDirection = Platform.OS !== 'web' && I18nManager.isRTL !== rtl;
        I18nManager.allowRTL(rtl);
        I18nManager.forceRTL(rtl);
        // Direction changes need a restart. Doing it only on the first run rules out a loop.
        if (firstRun && wrongDirection) return reloadAppAsync();
        useUi.setState({ locked: settings.fingerprintLock || settings.pinLock });
        setStatus('ready');
      })
      .catch((error) => {
        console.error(error);
        setStatus('failed');
      });
  }, []);

  const loaded = (fontsReady || fontError !== null) && status !== 'loading';
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => undefined);
  }, [loaded]);

  if (!loaded) return null;
  if (status === 'failed') return <StartupError />;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Themed />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const Themed = () => {
  const { theme, onboarded } = useSettings();
  const system = useColorScheme();
  const isDark = theme === 'system' ? system === 'dark' : theme === 'dark';
  const value = useMemo(() => ({ colors: isDark ? dark : light, isDark }), [isDark]);
  const { colors } = value;
  const locked = useUi((s) => s.locked);
  const t = useT();
  const todayDate = useToday();
  useAutoLock();

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.bg).catch(() => undefined);
  }, [colors.bg]);

  useEffect(() => {
    setupNotifications({ budget: t('channelBudget'), reminders: t('channelReminders') }).catch(console.warn);
  }, [t]);

  // Records subscriptions and repeating entries that came due since the last visit.
  useEffect(() => {
    write((d) => postDueRules(d, today()));
  }, [todayDate]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const open = (response: Notifications.NotificationResponse | null) => {
      const url = response?.notification.request.content.data?.url;
      if (typeof url === 'string' && url.startsWith('/')) router.push(url as never);
    };
    open(Notifications.getLastNotificationResponse());
    Notifications.clearLastNotificationResponse();
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, []);

  return (
    <ThemeContext.Provider value={value}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={{ flex: 1 }} importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={locked}>
          <Stack
            screenOptions={{
              header: ({ options, navigation, back }) => (
                <StackHeader title={options.title} right={options.headerRight?.({})} onBack={back ? navigation.goBack : undefined} />
              ),
              contentStyle: { backgroundColor: colors.hero[1] }, title: '',
            }}
          >
            <Stack.Protected guard={!onboarded}>
              <Stack.Screen name="onboarding" options={{ headerShown: false }} />
            </Stack.Protected>
            <Stack.Protected guard={onboarded}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="transaction/[id]" options={{ animation: 'slide_from_bottom' }} />
              {SCREENS.map((name) => <Stack.Screen key={name} name={name} />)}
            </Stack.Protected>
          </Stack>
        </View>
        <ToastHost />
        {locked && <LockScreen />}
      </View>
    </ThemeContext.Provider>
  );
};

export { ErrorBoundary } from '@/features/settings/components/StartupError';
