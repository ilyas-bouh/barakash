import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, type SharedValue } from 'react-native-reanimated';
import { Text, useColors, useTheme } from '@/ui';

const TICKS = 51;
/** The dial runs this many degrees to each side of the top. */
const REACH = 111.5;
const OUTER = 174;
const LENGTH = 44;
const BADGE = 207.5;

/** Lit ticks run from white at the ends to pale lilac at the top. */
const litColor = (angle: number) => {
  const top = Math.max(0, Math.cos((angle * Math.PI) / 180));
  return `rgb(${Math.round(255 - top * 5)}, ${Math.round(255 - top * 27)}, 255)`;
};

/** The half dial on the report. One spring moves the needle and lights the ticks. */
export const Gauge = ({ fill, badge, label, children }: { fill: number; badge: string; label: string; children: ReactNode }) => {
  const { width } = useWindowDimensions();
  const colors = useColors();
  const { isDark } = useTheme();
  const reduced = useReducedMotion();
  const k = Math.min(width, 430) / 420;
  const angle = useSharedValue(-REACH);
  const target = -REACH + Math.max(0, Math.min(1, fill)) * REACH * 2;

  useEffect(() => {
    angle.set(reduced ? target : withDelay(250, withSpring(target, { stiffness: 42, damping: 9.5 })));
  }, [angle, reduced, target]);

  const needle = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.get()}deg` }] }));
  const centre = (BADGE + 4) * k;
  // Everything turns around the centre of the dial, so each part is a tall box centred on it.
  const around = (radius: number) => ({ position: 'absolute' as const, top: centre - radius * k, height: radius * 2 * k, alignSelf: 'center' as const });
  return (
    <View style={{ height: centre + 78 * k, alignItems: 'center' }}>
      <View accessible accessibilityRole="image" accessibilityLabel={label} pointerEvents="none" style={{ position: 'absolute', top: 0, width: '100%' }}>
        {Array.from({ length: TICKS }, (_, i) => {
          const at = -REACH + (i / (TICKS - 1)) * REACH * 2;
          return (
            <View key={i} style={[around(OUTER), { width: 8.8 * k, transform: [{ rotate: `${at}deg` }] }]}>
              <View style={{ height: LENGTH * k, borderRadius: 5, backgroundColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.3)' }}>
                <Lit at={at} angle={angle} />
              </View>
            </View>
          );
        })}
        <Animated.View style={[around(BADGE), { width: 200, alignItems: 'center' }, needle]}>
          <View style={{ height: 27, borderRadius: 14, paddingHorizontal: 11, justifyContent: 'center', backgroundColor: isDark ? colors.ink : '#0D0A0D' }}>
            <Text variant="caption" weight="500" numberOfLines={1} style={{ color: isDark ? '#0D0A0D' : '#FFFFFF', fontVariant: ['tabular-nums'] }}>{badge}</Text>
          </View>
          <LinearGradient colors={isDark ? ['#F6F1F6', 'rgba(246,241,246,0)'] : ['#0D0A0D', 'rgba(13,10,13,0)']} locations={[0.35, 1]} style={{ width: 1.5, height: 92 * k }} />
        </Animated.View>
      </View>
      <View style={{ marginTop: centre - 76 * k, width: 236 * k, alignItems: 'center' }}>{children}</View>
    </View>
  );
};

const Lit = ({ at, angle }: { at: number; angle: SharedValue<number> }) => {
  const style = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, (angle.get() - at + 1) / 4)) }));
  return <Animated.View style={[{ flex: 1, borderRadius: 5, backgroundColor: litColor(at) }, style]} />;
};
