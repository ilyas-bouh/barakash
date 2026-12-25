import { STRINGS, type StringKey } from '@/locales/strings';
import type { AppLanguage } from '@/core/money/money';

export type { StringKey };
export type Vars = Record<string, string | number>;
export type Translate = (key: StringKey, vars?: Vars) => string;

const COLUMN: Record<AppLanguage, 0 | 1 | 2> = { en: 0, fr: 1, ar: 2 };

export const translate = (language: AppLanguage, key: StringKey, vars?: Vars): string => {
  const text: string = STRINGS[key][COLUMN[language]];
  return vars ? text.replace(/\{(\w+)\}/g, (match, name: string) => String(vars[name] ?? match)) : text;
};

export const isStringKey = (key: string): key is StringKey => key in STRINGS;
