import { Pressable, View } from 'react-native';
import { useApp } from '@/core/app';
import type { Category } from '@/core/db/schema';
import type { StringKey } from '@/core/i18n/translate';
import { percentOf } from '@/core/money/money';
import { go } from '@/core/routes';
import { Bar, Icon, Money, space, Text, useColors, Tile, type Tone } from '@/ui';
import { envelopeStatus, spendingRoom, type EnvelopeState, type EnvelopeStatus } from '../logic/budget';

export const STATUS: Record<EnvelopeStatus, { icon: string; tone: Tone; label: StringKey }> = {
  none: { icon: 'minus-circle-outline', tone: 'muted', label: 'statusNoLimit' },
  ok: { icon: 'check-circle-outline', tone: 'success', label: 'statusOk' },
  near: { icon: 'alert-outline', tone: 'attention', label: 'statusNear' },
  reached: { icon: 'alert-outline', tone: 'attention', label: 'statusReached' },
  over: { icon: 'alert-octagon-outline', tone: 'danger', label: 'statusOver' },
};

/** Smallest alert percentage from settings: the point where an envelope starts to look "near". */
export const useNearPercent = () => Number(useApp().settings.alertThresholds.split(',')[0]) || 90;

export const useStatusText = () => {
  const { t, money } = useApp();
  return (e: EnvelopeState, status: EnvelopeStatus) => {
    const room = spendingRoom(e);
    if (room === null) return t('statusNoLimit');
    const trim = { trim: true };
    if (status === 'over') return t('overBy', { amount: money(e.spent - room, trim) });
    if (status === 'reached') return t('statusReached');
    return t('leftOf', { left: money(room - e.spent, trim), limit: money(room, trim) });
  };
};

export const EnvelopeRow = ({ category, state, periodId }: { category: Category; state: EnvelopeState; periodId: number }) => {
  const { t, money, categoryName } = useApp();
  const colors = useColors();
  const near = useNearPercent();
  const statusText = useStatusText();
  const status = envelopeStatus(state, near);
  const { icon, tone } = STATUS[status];
  const room = spendingRoom(state);
  const share = room === null ? undefined : room <= 0 ? (state.spent > 0 ? 1 : 0) : state.spent / room;
  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: colors.sunken }}
      onPress={() => go(`/envelope/${category.id}`, { periodId })}
      style={{ flexDirection: 'row', gap: space.md, paddingHorizontal: space.lg, paddingVertical: 14 }}
    >
      <Tile icon={category.icon} color={category.color} size={42} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text variant="label" weight="400" tone="muted" numberOfLines={1}>{categoryName(category)}</Text>
        <Money minor={state.spent} options={{ trim: true }} variant="strong" />
        {share !== undefined && <Bar value={share} end="line" color={status === 'over' ? colors.danger : status === 'ok' ? undefined : colors.attention} />}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name={icon} tone={tone} size={16} />
          <Text variant="caption" tone={status === 'ok' ? 'muted' : tone} style={{ flex: 1 }}>{statusText(state, status)}</Text>
          {room !== null && room > 0 && <Text variant="caption" tone="muted">{`${percentOf(state.spent, room)}%`}</Text>}
        </View>
        {state.funded && <Text variant="caption" tone={state.available < 0 ? 'danger' : 'muted'}>{t('inEnvelope', { amount: money(state.available, { trim: true }) })}</Text>}
      </View>
    </Pressable>
  );
};
