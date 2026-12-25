import { useState } from 'react';
import { View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { useApp } from '@/core/app';
import type { ISODate } from '@/core/dates/dates';
import { go } from '@/core/routes';
import { space, Text, useColors } from '@/ui';
import { compact, niceScale, toMajor } from '../logic/scale';
import { useChartColors } from './chartColors';

const AXIS = 46;

export interface CashflowMonth {
  start: ISODate;
  end: ISODate;
  income: number;
  expense: number;
}

/** Income beside expenses for each month. Tapping a bar opens its transactions. */
export const CashflowChart = ({ months }: { months: CashflowMonth[] }) => {
  const { t, date, money, currency } = useApp();
  const colors = useColors();
  const chart = useChartColors();
  const [width, setWidth] = useState(0);
  const major = (minor: number) => toMajor(minor, currency.exponent);
  const scale = niceScale(months.flatMap((m) => [major(m.income), major(m.expense)]), true);
  const slot = (width - AXIS) / months.length;
  const bar = Math.min(20, Math.max(6, slot * 0.3));
  const rest = Math.max(slot - bar * 2 - 2, 2);
  const data = months.flatMap((m) => (['income', 'expense'] as const).map((type) => ({
    value: major(m[type]),
    frontColor: chart[type],
    spacing: type === 'income' ? 2 : rest,
    ...(type === 'income' ? { label: date(m.start, 'monthShort'), labelWidth: bar * 2 + 18 } : {}),
    onPress: () => go('/transactions', { type, from: m.start, to: m.end }),
  })));
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: space.lg }}>
        {(['income', 'expense'] as const).map((type) => (
          <View key={type} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: chart[type] }} />
            <Text variant="caption" tone="muted">{t(type)}</Text>
          </View>
        ))}
      </View>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessibilityLabel={months.map((m) => `${date(m.start, 'month')}: ${t('income')} ${money(m.income)}, ${t('expense')} ${money(m.expense)}`).join('. ')}
        style={{ direction: 'ltr' }}
      >
        {width > 0 && (
          <BarChart
            data={data}
            height={150}
            width={width - AXIS}
            barWidth={bar}
            initialSpacing={rest / 2}
            endSpacing={0}
            disableScroll
            barBorderTopLeftRadius={4}
            barBorderTopRightRadius={4}
            maxValue={scale.max}
            stepValue={scale.step}
            noOfSections={scale.sections}
            formatYLabel={(label) => compact(Number(label))}
            yAxisLabelWidth={AXIS}
            yAxisTextStyle={{ color: colors.muted, fontSize: 12 }}
            xAxisLabelTextStyle={{ color: colors.muted, fontSize: 12, textAlign: 'left' }}
            yAxisThickness={0}
            xAxisThickness={1}
            xAxisColor={colors.line}
            rulesColor={colors.line}
            rulesType="solid"
          />
        )}
      </View>
    </View>
  );
};
