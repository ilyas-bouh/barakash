import { useState } from 'react';
import { View } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { useApp } from '@/core/app';
import type { ISODate } from '@/core/dates/dates';
import { Text, useColors } from '@/ui';
import { compact, niceScale, toMajor } from '../logic/scale';
import { useChartColors } from './chartColors';

const AXIS = 46;
const HEIGHT = 150;

/** One line over time. Drag across it to read each date. */
export const TrendChart = ({ points }: { points: { date: ISODate; value: number }[] }) => {
  const { date, money, currency } = useApp();
  const colors = useColors();
  const chart = useChartColors();
  const [width, setWidth] = useState(0);
  const values = points.map((p) => toMajor(p.value, currency.exponent));
  const { min, max, step, sections } = niceScale(values, false);
  const plot = width - AXIS;
  const spacing = points.length > 1 ? (plot - 16) / (points.length - 1) : 0;
  const first = points[0];
  const last = points[points.length - 1];
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${date(first.date)}: ${money(first.value)}. ${date(last.date)}: ${money(last.value)}.`}
      style={{ direction: 'ltr' }}
    >
      {width > 0 && (
        <LineChart
          data={values.map((value) => ({ value: value - min }))}
          height={HEIGHT}
          width={plot}
          spacing={spacing}
          initialSpacing={8}
          endSpacing={8}
          disableScroll
          maxValue={max - min}
          stepValue={step}
          noOfSections={sections}
          yAxisLabelTexts={Array.from({ length: sections + 1 }, (_, i) => compact(min + step * i))}
          yAxisLabelWidth={AXIS}
          yAxisTextStyle={{ color: colors.muted, fontSize: 12 }}
          yAxisThickness={0}
          xAxisThickness={1}
          xAxisColor={colors.line}
          rulesColor={colors.line}
          rulesType="solid"
          rulesThickness={1}
          color={chart.income}
          thickness={2}
          hideDataPoints={points.length > 1}
          dataPointsColor={chart.income}
          dataPointsRadius={5}
          pointerConfig={{
            pointerColor: chart.income, radius: 5, pointerStripColor: colors.muted, pointerStripWidth: 1, pointerStripHeight: HEIGHT,
            pointerLabelWidth: 150, pointerLabelHeight: 56, autoAdjustPointerLabelPosition: true, activatePointersOnLongPress: false,
            pointerLabelComponent: (_items: unknown, _second: unknown, index: number) => {
              const p = points[index];
              return p ? (
                <View style={{ backgroundColor: colors.ink, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 }}>
                  <Text variant="caption" style={{ color: colors.bg }}>{date(p.date)}</Text>
                  <Text variant="label" weight="600" style={{ color: colors.bg }}>{money(p.value, { trim: true })}</Text>
                </View>
              ) : null;
            },
          }}
        />
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingStart: AXIS, marginTop: 4 }}>
        <Text variant="caption" tone="muted">{date(first.date, 'short')}</Text>
        {last !== first && <Text variant="caption" tone="muted">{date(last.date, 'short')}</Text>}
      </View>
    </View>
  );
};
