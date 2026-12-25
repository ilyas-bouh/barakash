import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { Icon } from './Icon';
import { Text, type Tone } from './Text';
import { NIGHT_STOPS, radius, space, TOUCH, useColors, useTheme } from './theme';

/** The dark-to-plum fill of main buttons and selected chips. Its parent must clip it. */
export const Night = () => (
  <LinearGradient colors={useColors().night} locations={NIGHT_STOPS} style={StyleSheet.absoluteFill} />
);

interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: string;
  kind?: 'primary' | 'soft' | 'plain' | 'danger';
  disabled?: boolean;
  busy?: boolean;
  grow?: boolean;
  style?: ViewStyle;
}

export const Button = ({ label, onPress, icon, kind = 'primary', disabled, busy, grow, style }: ButtonProps) => {
  const colors = useColors();
  const background = { primary: colors.night[1], soft: colors.primarySoft, plain: 'transparent', danger: colors.dangerSoft }[kind];
  const tone: Tone = { primary: 'onPrimary', soft: 'primary', plain: 'primary', danger: 'danger' }[kind] as Tone;
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={onPress}
      android_ripple={{ color: colors.line }}
      style={({ pressed }) => [
        {
          minHeight: TOUCH, paddingHorizontal: kind === 'plain' ? space.sm : 20, paddingVertical: space.sm,
          borderRadius: radius.pill, backgroundColor: background, flexDirection: 'row', alignItems: 'center',
          justifyContent: 'center', gap: space.sm, overflow: 'hidden', opacity: off ? 0.45 : pressed ? 0.85 : 1,
        },
        grow && { flex: 1 },
        style,
      ]}
    >
      {kind === 'primary' && <Night />}
      {icon && <Icon name={icon} size={20} tone={tone} />}
      <Text variant="strong" tone={tone} center style={{ flexShrink: 1 }}>{label}</Text>
    </Pressable>
  );
};

export const IconButton = ({ icon, label, onPress, tone = 'ink' }: { icon: string; label: string; onPress: () => void; tone?: Tone }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    hitSlop={4}
    style={({ pressed }) => ({ width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
  >
    <Icon name={icon} tone={tone} size={24} />
  </Pressable>
);

export const Chip = ({ label, icon, selected, onPress }: { label: string; icon?: string; selected?: boolean; onPress: () => void }) => {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={{ top: 5, bottom: 5 }}
      style={({ pressed }) => ({
        minHeight: 38, paddingHorizontal: 15, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', gap: 6,
        backgroundColor: selected ? colors.night[1] : colors.sunken, overflow: 'hidden', opacity: pressed ? 0.8 : 1,
      })}
    >
      {selected && <Night />}
      {icon && <Icon name={icon} size={18} tone={selected ? 'onPrimary' : 'muted'} />}
      <Text variant="label" weight={selected ? '500' : '400'} tone={selected ? 'onPrimary' : 'muted'} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
};

/** A switch between a few views. `glass` is the smaller, see-through one used on the hero. */
export function Segmented<T extends string>({ value, options, onChange, glass }: {
  value: T; options: { value: T; label: string }[]; onChange: (value: T) => void; glass?: boolean;
}) {
  const { colors, isDark } = useTheme();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: glass ? colors.glassButton : colors.sunken, borderRadius: radius.md, padding: glass ? 2 : 3 }}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(o.value)}
            hitSlop={glass ? { top: 8, bottom: 8 } : undefined}
            style={{
              flex: 1, minHeight: glass ? 32 : 42, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md - 2,
              paddingHorizontal: 4, backgroundColor: selected ? (isDark ? colors.outline : colors.bg) : 'transparent',
            }}
          >
            <Text variant="label" weight="500" tone={selected ? 'ink' : glass ? 'heroMuted' : 'muted'} center numberOfLines={1} adjustsFontSizeToFit>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Small rounded label beside an amount. With `trend` it also shows which way the amount moved. */
export const Tag = ({ label, trend }: { label: string; trend?: 'up' | 'down' }) => {
  const colors = useColors();
  const tone: Tone = trend === 'up' ? 'success' : trend === 'down' ? 'danger' : 'primary';
  const background = trend === 'up' ? colors.successSoft : trend === 'down' ? colors.dangerSoft : colors.primarySoft;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, minHeight: 22, paddingHorizontal: 9, borderRadius: 11, backgroundColor: background }}>
      <Text variant="caption" weight="600" tone={tone} numberOfLines={1}>{label}</Text>
      {trend && <Icon name={trend === 'up' ? 'arrow-top-right' : 'arrow-bottom-right'} size={13} tone={tone} />}
    </View>
  );
};
