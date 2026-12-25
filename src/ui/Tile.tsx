import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { I18nManager, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { Icon } from './Icon';
import { useColors } from './theme';

/** The small picture beside a name. Rounded square for accounts, budgets and jars; `round` for transactions. */
export const Tile = ({ icon, color, size = 42, round }: { icon: string; color: string; size?: number; round?: boolean }) => {
  const colors = useColors();
  return (
    <View
      style={{
        width: size, height: size, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.tile,
        borderRadius: round ? size / 2 : size * 0.26, borderWidth: 1, borderColor: colors.line,
      }}
    >
      <Icon name={icon} size={size * 0.54} color={color} />
    </View>
  );
};

/**
 * Progress towards a target or a limit. Jars end in a round knob and budgets in an upright marker.
 * `color` replaces the gradient when the amount needs attention.
 */
export const Bar = ({ value, color, height = 5, end }: { value: number; color?: string; height?: number; end?: 'dot' | 'line' }) => {
  const colors = useColors();
  const width = useSharedValue(0);
  const target = Math.max(0, Math.min(value, 1));
  useEffect(() => {
    width.set(withDelay(120, withSpring(target, { stiffness: 60, damping: 14, overshootClamping: target > 0.9 })));
  }, [target, width]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.max(0, Math.min(width.get(), 1)) * 100}%` }));
  const tip = color ?? colors.progress[2];
  const [from, to] = I18nManager.isRTL ? [1, 0] : [0, 1];
  return (
    <View style={{ height: Math.max(height, end === 'line' ? 17 : end === 'dot' ? 9 : height), justifyContent: 'center' }}>
      <View style={[{ position: 'absolute', start: 0, end: 0, height, borderRadius: height / 2, backgroundColor: colors.sunken }]} />
      <Animated.View style={[{ height, justifyContent: 'center' }, fill]}>
        <LinearGradient
          colors={color ? [color, color] : colors.progress}
          start={{ x: from, y: 0 }}
          end={{ x: to, y: 0 }}
          style={[StyleSheet.absoluteFill, { borderRadius: height / 2 }]}
        />
        {end === 'dot' && <View style={{ position: 'absolute', end: -1, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.bg, borderWidth: 1.5, borderColor: tip }} />}
        {end === 'line' && <View style={{ position: 'absolute', end: -1, width: 2, height: 17, borderRadius: 1, backgroundColor: tip }} />}
      </Animated.View>
    </View>
  );
};
