import { useEffect, useId } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useApp } from '@/core/app';
import { CountUp, Icon, space, Text, useColors } from '@/ui';
import { arcPath, pointAt, RING, sliceAngles } from '../logic/ring';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const VIEW = 180;

export interface RingSlice {
  key: string;
  label: string;
  icon: string;
  value: number;
}

/** How a total splits between categories, as a ring with a list beside it. Tap either to see one alone. */
export const BudgetRing = ({ caption, total, slices, selected, onSelect, size }: {
  caption: string; total: number; slices: RingSlice[]; selected: string | null; onSelect: (key: string | null) => void; size: number;
}) => {
  const { money } = useApp();
  const colors = useColors();
  const reduced = useReducedMotion();
  const sweep = useSharedValue(0);
  const angles = sliceAngles(slices.map((s) => s.value));
  const chosen = slices.find((s) => s.key === selected);
  const k = size / VIEW;

  useEffect(() => {
    sweep.set(reduced ? 380 : withDelay(200, withTiming(380, { duration: 1500, easing: Easing.bezier(0.45, 0.05, 0.15, 1) })));
  }, [reduced, sweep]);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} viewBox="-90 -90 180 180" style={{ position: 'absolute' }}>
          <Circle r={59} fill={colors.sunken} />
          <Circle r={52} fill={colors.bg} />
          {slices.map((s, i) => (
            <Slice key={s.key} index={i} from={angles[i][0]} to={angles[i][1]} sweep={sweep} active={s.key === selected} dimmed={selected !== null && s.key !== selected} />
          ))}
        </Svg>
        {slices.map((s, i) => <Mark key={s.key} at={angles[i][0] + 12} k={k} icon={s.icon} light={i < 3} sweep={sweep} />)}
        <View style={{ width: 98 * k, alignItems: 'center' }}>
          <Text variant="caption" tone="muted" center numberOfLines={1} style={{ fontSize: 10.5, lineHeight: 15 }}>{chosen?.label ?? caption}</Text>
          <CountUp minor={chosen?.value ?? total} options={{ trim: true, bare: true }} variant="heading" center numberOfLines={1} adjustsFontSizeToFit />
        </View>
      </View>
      <View style={{ flex: 1 }}>
        {slices.map((s, i) => (
          <Pressable
            key={s.key}
            accessibilityRole="button"
            accessibilityState={{ selected: s.key === selected }}
            accessibilityLabel={`${s.label}: ${money(s.value)}`}
            hitSlop={{ top: 4, bottom: 4 }}
            onPress={() => onSelect(s.key === selected ? null : s.key)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 34, opacity: selected !== null && s.key !== selected ? 0.45 : 1 }}
          >
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: colors.ring[i] }} />
            <Text variant="label" numberOfLines={1} style={{ flex: 1 }}>{s.label}</Text>
            <Text variant="label" weight="400" style={{ fontVariant: ['tabular-nums'] }}>{money(s.value, { trim: true, bare: true })}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

const Slice = ({ index, from, to, sweep, active, dimmed }: { index: number; from: number; to: number; sweep: SharedValue<number>; active: boolean; dimmed: boolean }) => {
  const colors = useColors();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const start = from + RING.cap;
  const end = Math.max(to - RING.cap, start + 0.1);
  const length = ((end - start) * Math.PI * RING.radius) / 180;
  const [x1, y1] = pointAt(from);
  const [x2, y2] = pointAt(to - 0.5);
  const color = colors.ring[index];
  // The dash uncovers the arc as the sweep passes it.
  const animated = useAnimatedProps(() => {
    const shown = Math.max(0, Math.min(1, (sweep.get() - start) / (end - start)));
    return { strokeDashoffset: length * (1 - shown), strokeOpacity: sweep.get() > from + 2 ? 1 : 0 };
  });
  return (
    <>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>
          <Stop offset="0" stopColor={color} stopOpacity={0.9} />
          <Stop offset="1" stopColor={color} />
        </LinearGradient>
      </Defs>
      <AnimatedPath
        d={arcPath(start, end)}
        fill="none"
        stroke={`url(#${id})`}
        strokeWidth={active ? RING.thickness + 4 : RING.thickness}
        strokeLinecap="round"
        strokeDasharray={[length, length + 60]}
        opacity={dimmed ? 0.35 : 1}
        animatedProps={animated}
      />
    </>
  );
};

/** Category icon near the start of its slice. It pops in just after the sweep passes. */
const Mark = ({ at, k, icon, light, sweep }: { at: number; k: number; icon: string; light: boolean; sweep: SharedValue<number> }) => {
  const colors = useColors();
  const [x, y] = pointAt(at);
  const style = useAnimatedStyle(() => {
    const passed = Math.max(0, Math.min(1, (sweep.get() - at) / 14));
    return { opacity: passed, transform: [{ translateX: x * k }, { translateY: y * k }, { scale: passed }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute' }, style]}><Icon name={icon} size={13} color={light ? '#FFFFFF' : colors.ringInk} /></Animated.View>;
};
