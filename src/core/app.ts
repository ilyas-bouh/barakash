import * as Haptics from 'expo-haptics';
import { useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import { useToday } from './useToday';
import { db } from './db/client';
import { RuleError, type AppDb } from './db/types';
import { afterWrite } from './effects';
import { formatDate, formatHijri, type DateStyle } from './i18n/format';
import { isStringKey, translate, type StringKey, type Translate, type Vars } from './i18n/translate';
import type { ISODate } from './dates/dates';
import { currencyByCode, formatMoney, type FormatOptions } from './money/money';
import { refresh, useDb } from './store';
import type { Category } from './db/schema';
import { getSettings } from '@/features/settings/data/settings';
import { toHijri } from '@/features/zakat/logic/hijri';

export const useSettings = () => useDb(getSettings);

export const useT = (): Translate => {
  const { language } = useSettings();
  return useCallback((key: StringKey, vars?: Vars) => translate(language, key, vars), [language]);
};

/** Everything a screen needs to show text, money and dates in the user's language. */
export const useApp = () => {
  const settings = useSettings();
  const t = useT();
  const today = useToday();
  const { language, hijriOffset } = settings;
  const currency = useMemo(() => currencyByCode(settings.currency), [settings.currency]);
  return useMemo(
    () => ({
      settings, t, today, currency, language,
      money: (minor: number, options?: FormatOptions) => formatMoney(minor, currency, language, options),
      date: (date: ISODate, style?: DateStyle) => formatDate(date, language, style),
      hijri: (date: ISODate) => formatHijri(toHijri(date, hijriOffset), language),
      categoryName: (c: Pick<Category, 'name' | 'builtIn'>) =>
        c.builtIn && isStringKey(c.builtIn) ? t(c.builtIn) : c.name,
    }),
    [settings, t, today, currency, language, hijriOffset],
  );
};

export type WriteResult<T> = { ok: true; value: T } | { ok: false };

/** Runs a database write, refreshes the screens, then sends any budget alerts. */
export const write = <T,>(action: (db: AppDb) => T): WriteResult<T> => {
  try {
    const value = action(db);
    refresh();
    afterWrite();
    return { ok: true, value };
  } catch (error) {
    const { language } = getSettings(db);
    if (!(error instanceof RuleError)) console.error(error);
    Alert.alert(
      translate(language, 'errorTitle'),
      translate(language, error instanceof RuleError ? error.code : 'errorGeneric'),
    );
    return { ok: false };
  }
};

export const haptic = (kind: 'tap' | 'success' | 'warning') => {
  if (!getSettings(db).hapticsEnabled) return;
  const run = kind === 'tap' ? Haptics.selectionAsync()
    : Haptics.notificationAsync(kind === 'success' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning);
  run.catch(() => undefined);
};

export const confirm = (t: Translate, title: StringKey, body: StringKey, action: StringKey, onConfirm: () => void) =>
  Alert.alert(t(title), t(body), [
    { text: t('cancel'), style: 'cancel' },
    { text: t(action), style: 'destructive', onPress: onConfirm },
  ]);
