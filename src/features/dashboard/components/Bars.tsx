import { Pressable, View } from 'react-native';
import { percentOf } from '@/core/money/money';
import { go } from '@/core/routes';
import { Bar, Icon, Money, space, Text, useColors } from '@/ui';
import { useChartColors } from './chartColors';

export interface CategoryShare {
  id: number | null;
  name: string;
  icon: string;
  total: number;
}

/** Spending per category, largest first. The name beside each bar says what it is. */
export const CategoryBars = ({ items, total, from, to }: { items: CategoryShare[]; total: number; from: string; to: string }) => {
  const chart = useChartColors();
  const colors = useColors();
  const largest = Math.max(...items.map((i) => i.total));
  return (
    <View>
      {items.map((item) => (
        <Pressable
          key={String(item.id)}
          accessibilityRole="button"
          android_ripple={{ color: colors.sunken }}
          onPress={() => go('/transactions', { categoryId: item.id ?? 'none', type: 'expense', from, to })}
          style={{ gap: 6, paddingVertical: space.sm, minHeight: 52, justifyContent: 'center' }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Icon name={item.icon} size={18} tone="muted" />
            <Text variant="label" style={{ flex: 1 }} numberOfLines={1}>{item.name}</Text>
            <Text variant="caption" tone="muted">{`${percentOf(item.total, total)}%`}</Text>
            <Money minor={item.total} options={{ trim: true }} variant="label" weight="600" />
          </View>
          <Bar value={item.total / largest} color={chart.expense} />
        </Pressable>
      ))}
    </View>
  );
};

export interface Slice {
  key: 'cash' | 'gold' | 'silver' | 'crypto' | 'other';
  label: string;
  value: number;
}

/** What the wealth is made of, as one divided bar with a labelled list below. */
export const Allocation = ({ slices }: { slices: Slice[] }) => {
  const chart = useChartColors();
  const total = slices.reduce((s, x) => s + x.value, 0);
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: 2, height: 22, borderRadius: 6, overflow: 'hidden' }} importantForAccessibility="no-hide-descendants">
        {slices.map((s) => <View key={s.key} style={{ flex: s.value / total, minWidth: 3, backgroundColor: chart[s.key] }} />)}
      </View>
      {slices.map((s) => (
        <View key={s.key} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: chart[s.key] }} />
          <Text style={{ flex: 1 }}>{s.label}</Text>
          <Text variant="label" tone="muted">{`${percentOf(s.value, total)}%`}</Text>
          <Money minor={s.value} options={{ trim: true }} variant="strong" />
        </View>
      ))}
    </View>
  );
};
