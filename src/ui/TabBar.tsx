import { useEffect, type ReactNode } from 'react';
import { I18nManager, Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Night } from './Button';
import { Icon } from './Icon';
import { useColors } from './theme';

export type TabIconName = 'home' | 'goals' | 'report' | 'more';

export interface TabItem {
  key: string;
  icon: TabIconName;
  label: string;
}

const DISC = 53;
/** Start of each disc inside the bar. The add button sits in the gap in the middle. */
const STARTS = [2.5, 55, 179, 231.5];
const POP = { stiffness: 380, damping: 17 };

const HOUSE = 'M4.6 9.9 10.5 4.7a2.3 2.3 0 0 1 3 0L19.4 9.9a2.3 2.3 0 0 1 .8 1.7v6a2.8 2.8 0 0 1-2.8 2.8H6.6a2.8 2.8 0 0 1-2.8-2.8v-6a2.3 2.3 0 0 1 .8-1.7z';
const SMILE = 'M8.6 14.2c1.8 2 5 2 6.8 0';
const star = (cx: number, cy: number, r: number) => {
  const q = r * 0.2;
  return `M${cx} ${cy - r}Q${cx + q} ${cy - q} ${cx + r} ${cy}Q${cx + q} ${cy + q} ${cx} ${cy + r}Q${cx - q} ${cy + q} ${cx - r} ${cy}Q${cx - q} ${cy - q} ${cx} ${cy - r}z`;
};
const STARS = [star(15.2, 9, 6.6), star(6.7, 16.8, 4.3)];
const BARS = ['M8.8 17v-2.8', 'M12 17v-7', 'M15.2 17v-4.8'];
const GEAR = `M${Array.from({ length: 90 }, (_, i) => {
  const angle = (i / 90) * Math.PI * 2;
  const r = 8 + 1.05 * Math.cos(6 * angle + Math.PI);
  return `${(12 + r * Math.cos(angle)).toFixed(2)} ${(12 + r * Math.sin(angle)).toFixed(2)}`;
}).join('L')}z`;

/** Each icon as an outline, or filled with its details cut out in `hole`. */
const draw = (name: TabIconName, ink: string, hole?: string): ReactNode => {
  const fill = hole ? ink : 'none';
  const detail = hole ?? ink;
  const width = hole ? 1.65 : 1.25;
  switch (name) {
    case 'home': return <><Path d={HOUSE} fill={fill} /><Path d={SMILE} stroke={detail} strokeWidth={width} /></>;
    case 'goals': return STARS.map((d) => <Path key={d} d={d} fill={fill} />);
    case 'report': return <><Rect x="4.3" y="2.7" width="15.4" height="18.6" rx="3.6" fill={fill} />{BARS.map((d) => <Path key={d} d={d} stroke={detail} strokeWidth={width} />)}</>;
    case 'more': return <><Path d={GEAR} fill={fill} /><Circle cx="12" cy="12" r="2.7" fill={hole ?? 'none'} /></>;
  }
};

const Drawing = ({ name, hole }: { name: TabIconName; hole?: string }) => {
  const { ink } = useColors();
  return (
    <Svg width={25} height={25} viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round">
      {draw(name, ink, hole)}
    </Svg>
  );
};

const Tab = ({ item, selected, start, onPress }: { item: TabItem; selected: boolean; start: number; onPress: () => void }) => {
  const colors = useColors();
  const on = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    on.set(withSpring(selected ? 1 : 0, POP));
  }, [selected, on]);
  const filled = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(on.get(), 1)), transform: [{ scale: 0.2 + 0.8 * on.get() }] }));
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={item.label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({ position: 'absolute', top: 3, start, width: DISC, height: DISC, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.88 : 1 }] })}
    >
      <Drawing name={item.icon} />
      <Animated.View style={[{ position: 'absolute' }, filled]}><Drawing name={item.icon} hole={colors.tabDisc} /></Animated.View>
    </Pressable>
  );
};

/** The floating pill. A drop of colour runs to the tab that was tapped. */
export const TabBar = ({ items, current, onSelect, addLabel, onAdd }: {
  items: TabItem[]; current: string; onSelect: (key: string) => void; addLabel: string; onAdd: () => void;
}) => {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const index = items.findIndex((i) => i.key === current);
  const x = useSharedValue(STARTS[Math.max(index, 0)]);
  const shown = useSharedValue(0);
  const turn = useSharedValue(0);

  useEffect(() => {
    if (index < 0 || x.get() === STARTS[index]) return;
    if (reduced) { x.set(STARTS[index]); return; }
    x.set(withSpring(STARTS[index], { stiffness: 230, damping: 25 }));
    shown.set(withSequence(withTiming(1, { duration: 90 }), withTiming(1, { duration: 130 }), withTiming(0, { duration: 260 })));
  }, [index, reduced, shown, x]);

  const direction = I18nManager.isRTL ? -1 : 1;
  const drop = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateX: x.get() * direction }, { scaleX: 1 + shown.get() * 0.35 }, { scaleY: 1 - shown.get() * 0.12 }],
  }));
  const plus = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', start: 0, end: 0, bottom: insets.bottom + 16, alignItems: 'center' }}>
      <View accessibilityRole="tablist" style={{ width: 287, height: 59, borderRadius: 30, backgroundColor: colors.tabBar }}>
        {STARTS.map((start) => (
          <View key={start} style={{ position: 'absolute', top: 3, start, width: DISC, height: DISC, borderRadius: DISC / 2, backgroundColor: colors.tabDisc }} />
        ))}
        <Animated.View style={[{ position: 'absolute', top: 3, start: 0, width: DISC, height: DISC, borderRadius: DISC / 2, overflow: 'hidden' }, drop]}>
          <LinearGradient colors={[colors.heroGlow[0], colors.progress[0]]} style={{ flex: 1 }} />
        </Animated.View>
        {items.map((item, i) => <Tab key={item.key} item={item} selected={i === index} start={STARTS[i]} onPress={() => onSelect(item.key)} />)}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={addLabel}
          onPress={() => {
            if (!reduced) turn.set(withSequence(withTiming(0, { duration: 0 }), withSpring(180, { stiffness: 170, damping: 13 })));
            onAdd();
          }}
          style={({ pressed }) => ({
            position: 'absolute', top: -5, start: 109, width: 69, height: 69, borderRadius: 35, backgroundColor: colors.night[1],
            boxShadow: '0px 10px 16px -3px rgba(70,35,72,0.34)', transform: [{ scale: pressed ? 0.9 : 1 }],
          })}
        >
          <View style={{ flex: 1, borderRadius: 35, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            <Night />
            <Animated.View style={plus}><Icon name="plus" tone="onPrimary" size={30} /></Animated.View>
          </View>
        </Pressable>
      </View>
    </View>
  );
};
