import { useApp } from '@/core/app';
import type { Asset } from '@/core/db/schema';
import type { StringKey } from '@/core/i18n/translate';
import { frac, toDecimalString } from '@/core/money/fraction';

export const ASSET_ICON: Record<Asset['kind'], string> = { gold: 'gold', silver: 'circle-multiple-outline', crypto: 'bitcoin', other: 'package-variant-closed' };
export const ASSET_COLOR: Record<Asset['kind'], string> = { gold: '#B7860B', silver: '#6B7C79', crypto: '#C8553D', other: '#5E6BB8' };
export const OTHER_TYPES: [NonNullable<Asset['otherType']>, StringKey, string][] = [
  ['property', 'otherProperty', 'home-city-outline'], ['vehicle', 'otherVehicle', 'car-outline'], ['stocks', 'otherStocks', 'chart-line'],
  ['business', 'otherBusiness', 'store-outline'], ['other', 'otherOther', 'package-variant-closed'],
];

export const grams = (weightMg: number) => toDecimalString(frac(weightMg, 1000), 3);
export const finenessPercent = (fineness: number) => `${toDecimalString(frac(fineness, 100), 2)}%`;

export const useAssetDescription = () => {
  const { t } = useApp();
  return (a: Pick<Asset, 'kind' | 'weightMg' | 'karat' | 'fineness' | 'quantity' | 'symbol' | 'otherType' | 'purpose'>): string => {
    const jewelry = a.purpose === 'jewelry' ? ` \u00b7 ${t('jewelry')}` : '';
    if (a.kind === 'gold') return `${t('gramsN', { n: grams(a.weightMg ?? 0) })} \u00b7 ${t('karatN', { n: a.karat ?? 24 })}${jewelry}`;
    if (a.kind === 'silver') return `${t('gramsN', { n: grams(a.weightMg ?? 0) })} \u00b7 ${finenessPercent(a.fineness ?? 9999)}${jewelry}`;
    if (a.kind === 'crypto') return `${a.quantity} ${a.symbol ?? ''}`.trim();
    return t(OTHER_TYPES.find(([key]) => key === a.otherType)?.[1] ?? 'otherOther');
  };
};
