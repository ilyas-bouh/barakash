import { toLocalDate, type ISODate } from '@/core/dates/dates';
import type { AppLanguage } from '@/core/money/money';
import type { HijriDate } from '@/features/zakat/logic/hijri';

const LOCALE: Record<AppLanguage, string> = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-MA-u-nu-latn' };

export type DateStyle = 'full' | 'medium' | 'short' | 'month' | 'monthShort' | 'weekday';

const STYLES: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  full: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
  medium: { day: 'numeric', month: 'short', year: 'numeric' },
  short: { day: 'numeric', month: 'short' },
  month: { month: 'long', year: 'numeric' },
  monthShort: { month: 'short' },
  weekday: { weekday: 'long', day: 'numeric', month: 'long' },
};

const cache = new Map<string, Intl.DateTimeFormat>();

export const formatDate = (date: ISODate, language: AppLanguage, style: DateStyle = 'medium'): string => {
  const key = `${language}:${style}`;
  let formatter = cache.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(LOCALE[language], { ...STYLES[style], calendar: 'gregory' });
    cache.set(key, formatter);
  }
  return formatter.format(toLocalDate(date));
};

const HIJRI_MONTHS: Record<AppLanguage, readonly string[]> = {
  en: ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', 'Shaaban', 'Ramadan', 'Shawwal', 'Dhu al-Qadah', 'Dhu al-Hijjah'],
  fr: ['Mouharram', 'Safar', 'Rabia al awal', 'Rabia ath-thani', 'Joumada al oula', 'Joumada ath-thania', 'Rajab', 'Chaabane', 'Ramadan', 'Chawwal', 'Dhou al qi\u2019da', 'Dhou al-hijja'],
  ar: ['محرم', 'صفر', 'ربيع الأول', 'ربيع الثاني', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'],
};

export const hijriMonths = (language: AppLanguage) => HIJRI_MONTHS[language];

export const formatHijri = (h: HijriDate, language: AppLanguage): string =>
  `${h.day} ${HIJRI_MONTHS[language][h.month - 1]} ${h.year}${language === 'ar' ? ' هـ' : language === 'fr' ? ' H' : ' AH'}`;
