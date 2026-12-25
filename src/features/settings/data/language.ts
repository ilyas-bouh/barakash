import { reloadAppAsync } from 'expo';
import { I18nManager, Platform } from 'react-native';
import { write } from '@/core/app';
import type { AppLanguage } from '@/core/money/money';
import { updateSettings } from './settings';

/** Arabic flips the whole layout, which only takes effect after a restart. */
export const changeLanguage = async (language: AppLanguage) => {
  if (!write((db) => updateSettings(db, { language })).ok) return;
  const rtl = language === 'ar';
  if (Platform.OS === 'web' || I18nManager.isRTL === rtl) return;
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  await reloadAppAsync();
};
