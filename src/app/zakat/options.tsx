import { useApp, write } from '@/core/app';
import { updateSettings } from '@/features/settings/data/settings';
import { ZakatOptions } from '@/features/zakat/components/ZakatOptions';
import { refreshHawlDue } from '@/features/zakat/data/zakat';
import { Notice, Screen, Select } from '@/ui';

export default function ZakatOptionsScreen() {
  const { t, settings, hijri, today } = useApp();
  return (
    <Screen title={t('zakatOptions')}>
      <ZakatOptions />
      <Select
        label={t('hijriAdjust')}
        value={settings.hijriOffset}
        options={[-2, -1, 0, 1, 2].map((n) => ({ value: n, label: n === 0 ? t('noAdjustment') : t('adjustDays', { n: n > 0 ? `+${n}` : `\u2212${-n}` }) }))}
        onChange={(hijriOffset) => write((db) => db.transaction((tx) => { updateSettings(tx, { hijriOffset }); refreshHawlDue(tx, settings.zakatYear, hijriOffset); }))}
        hint={t('hijriAdjustHint', { date: hijri(today) })}
      />
      <Notice tone="primary">{t('zakatDisclaimer')}</Notice>
    </Screen>
  );
}
