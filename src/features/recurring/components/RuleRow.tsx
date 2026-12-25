import { useApp } from '@/core/app';
import type { Category, RecurringRule } from '@/core/db/schema';
import { diffDays } from '@/core/dates/dates';
import { go } from '@/core/routes';
import { Row, useColors, Tile } from '@/ui';
import { useFrequencyText } from './useFrequencyText';

export const RuleRow = ({ rule, category }: { rule: RecurringRule; category?: Category }) => {
  const { t, money, date, today } = useApp();
  const colors = useColors();
  const frequency = useFrequencyText();
  const days = rule.nextDate ? diffDays(today, rule.nextDate) : null;
  const next = !rule.active ? t('paused') : days === null ? t('ended')
    : days === 0 ? t('dueToday') : days === 1 ? t('dueTomorrow') : t('nextOn', { date: date(rule.nextDate!, 'short') });
  return (
    <Row
      leading={<Tile size={42} icon={category?.icon ?? 'calendar-sync-outline'} color={category?.color ?? colors.muted} />}
      title={rule.name}
      subtitle={`${frequency(rule)} \u00b7 ${next}`}
      subtitleTone={rule.active && days !== null && days <= 1 ? 'attention' : 'muted'}
      value={money(rule.type === 'income' ? rule.amountMinor : -rule.amountMinor, { signed: true })}
      valueTone={rule.type === 'income' ? 'success' : 'ink'}
      onPress={() => go('/recurring/edit', { id: rule.id })}
    />
  );
};
