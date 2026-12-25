import { useApp, write } from '@/core/app';
import type { Settings } from '@/core/db/schema';
import { updateSettings } from '@/features/settings/data/settings';
import { Card, Segmented, Text, Toggle } from '@/ui';
import { refreshHawlDue } from '../data/zakat';

export type ZakatChoices = Pick<Settings, 'zakatNisab' | 'zakatYear' | 'zakatJewelry' | 'zakatDebts' | 'zakatJars'>;

/** Choices where scholars differ, each with a short explanation. Used in options and in the review. */
export const ZakatOptions = () => {
  const { t, settings } = useApp();
  const set = (patch: Partial<ZakatChoices>) => write((db) => db.transaction((tx) => {
    updateSettings(tx, patch);
    if (patch.zakatYear) refreshHawlDue(tx, patch.zakatYear, settings.hijriOffset);
  }));
  return (
    <>
      <Card>
        <Text variant="strong">{t('nisabBasis')}</Text>
        <Segmented value={settings.zakatNisab} onChange={(zakatNisab) => set({ zakatNisab })} options={[{ value: 'gold', label: t('nisabGold') }, { value: 'silver', label: t('nisabSilver') }]} />
        <Text variant="caption" tone="muted">{t('nisabBasisNote')}</Text>
      </Card>
      <Card>
        <Text variant="strong">{t('yearType')}</Text>
        <Segmented value={settings.zakatYear} onChange={(zakatYear) => set({ zakatYear })} options={[{ value: 'lunar', label: t('lunarYear') }, { value: 'solar', label: t('solarYear') }]} />
        <Text variant="caption" tone="muted">{t('yearTypeNote')}</Text>
      </Card>
      <Card padded={false}>
        <Toggle label={t('includeJewelry')} note={t('includeJewelryNote')} value={settings.zakatJewelry} onChange={(zakatJewelry) => set({ zakatJewelry })} />
        <Toggle label={t('deductDebts')} note={t('deductDebtsNote')} value={settings.zakatDebts} onChange={(zakatDebts) => set({ zakatDebts })} />
        <Toggle label={t('includeJars')} note={t('includeJarsNote')} value={settings.zakatJars} onChange={(zakatJars) => set({ zakatJars })} />
      </Card>
    </>
  );
};
