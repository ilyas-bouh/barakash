import { useApp } from '@/core/app';
import type { RecurringRule } from '@/core/db/schema';
import type { StringKey } from '@/core/i18n/translate';

const ONE: Record<RecurringRule['frequency'], StringKey> = { weekly: 'everyWeek', monthly: 'everyMonth', yearly: 'everyYear' };
const MANY: Record<RecurringRule['frequency'], StringKey> = { weekly: 'everyNWeeks', monthly: 'everyNMonths', yearly: 'everyNYears' };

export const useFrequencyText = () => {
  const { t } = useApp();
  return (r: Pick<RecurringRule, 'frequency' | 'every'>) => (r.every === 1 ? t(ONE[r.frequency]) : t(MANY[r.frequency], { n: r.every }));
};
