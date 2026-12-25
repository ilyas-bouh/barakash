import { Pressable, View } from 'react-native';
import { useApp } from '@/core/app';
import { go } from '@/core/routes';
import { Bar, Money, space, Tag, Text, useColors, Tile } from '@/ui';
import type { JarWithSaved } from '../data/jars';
import { planJar } from '../logic/jars';

export const JarRow = ({ jar }: { jar: JarWithSaved }) => {
  const { t, today, money } = useApp();
  const colors = useColors();
  const plan = planJar(jar.saved, jar.targetMinor, jar.deadline, today);
  const note = plan.reached ? t('jarReached') : plan.overdue ? t('jarOverdue')
    : plan.monthly !== null ? t('jarMonthly', { amount: money(plan.monthly, { trim: true }) }) : t('jarRemaining', { amount: money(plan.remaining, { trim: true }) });
  return (
    <Pressable accessibilityRole="button" android_ripple={{ color: colors.sunken }} onPress={() => go(`/jar/${jar.id}`)} style={{ flexDirection: 'row', gap: space.md, paddingHorizontal: space.lg, paddingVertical: 14 }}>
      <Tile icon={jar.icon} color={jar.color} size={42} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text variant="label" weight="400" tone="muted" numberOfLines={1}>{jar.name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Money minor={jar.saved} options={{ trim: true }} variant="strong" />
          <Tag label={`${plan.percent}%`} />
        </View>
        <Bar value={plan.percent / 100} end="dot" />
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Text variant="caption" tone={plan.reached ? 'success' : plan.overdue ? 'attention' : 'muted'} style={{ flex: 1 }}>{note}</Text>
          <Money minor={jar.targetMinor} options={{ trim: true }} variant="caption" />
        </View>
      </View>
    </Pressable>
  );
};
