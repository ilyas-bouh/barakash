import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { HERO_STOPS, useColors } from './theme';

const GLOW = 520;

const Glow = ({ color }: { color: string }) => {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width={GLOW} height={GLOW}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={0.75} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={GLOW} height={GLOW} fill={`url(#${id})`} />
    </Svg>
  );
};

/**
 * The lilac-to-peach background. Two soft lights drift through it, and a stronger wave runs
 * each time `surgeKey` changes. It rests while `active` is false.
 */
export const HeroGradient = ({ surgeKey, active }: { surgeKey: string; active: boolean }) => {
  const colors = useColors();
  const reduced = useReducedMotion();
  const drift = useSharedValue(0);
  const surge = useSharedValue(0);

  useEffect(() => {
    if (reduced || !active) return;
    drift.set(withRepeat(withTiming(1, { duration: 11000, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(drift);
  }, [active, reduced, drift]);

  useEffect(() => {
    if (!reduced) surge.set(withSequence(withTiming(1, { duration: 350 }), withTiming(0, { duration: 1500 })));
  }, [surgeKey, reduced, surge]);

  const first = useAnimatedStyle(() => ({
    transform: [
      { translateX: -170 + drift.get() * 210 + surge.get() * 60 },
      { translateY: -270 + drift.get() * 90 + surge.get() * 70 },
      { scale: 1 + surge.get() * 0.2 },
    ],
  }));
  const second = useAnimatedStyle(() => ({
    transform: [
      { translateX: 120 - drift.get() * 190 - surge.get() * 60 },
      { translateY: 60 - drift.get() * 110 - surge.get() * 70 },
      { scale: 1 + surge.get() * 0.2 },
    ],
  }));

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <LinearGradient colors={colors.hero} locations={HERO_STOPS} style={StyleSheet.absoluteFill} />
      <Animated.View style={[{ position: 'absolute', top: 0, start: 0 }, first]}><Glow color={colors.heroGlow[0]} /></Animated.View>
      <Animated.View style={[{ position: 'absolute', top: 0, start: 0 }, second]}><Glow color={colors.heroGlow[1]} /></Animated.View>
    </View>
  );
};
