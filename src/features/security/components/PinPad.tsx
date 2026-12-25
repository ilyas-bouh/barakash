import { Pressable, View } from 'react-native';
import { useT } from '@/core/app';
import { Icon, Text, useColors } from '@/ui';
import { PIN_LENGTH } from '../data/pin';

export const PinPad = ({ value, onChange, onFingerprint, disabled }: {
  value: string; onChange: (value: string) => void; onFingerprint?: () => void; disabled?: boolean;
}) => {
  const colors = useColors();
  const t = useT();
  const press = (key: string) => {
    if (disabled) return;
    if (key === 'back') onChange(value.slice(0, -1));
    else if (value.length < PIN_LENGTH) onChange(value + key);
  };
  const rows = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], [onFingerprint ? 'finger' : '', '0', 'back']];
  return (
    <View style={{ alignItems: 'center', gap: 28 }}>
      <View accessible accessibilityLabel={t('pinDigits', { n: value.length, total: PIN_LENGTH })} style={{ flexDirection: 'row', gap: 14 }}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <View key={i} style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: colors.primary, backgroundColor: i < value.length ? colors.primary : 'transparent' }} />
        ))}
      </View>
      <View style={{ direction: 'ltr', gap: 12, opacity: disabled ? 0.4 : 1 }}>
        {rows.map((row, r) => (
          <View key={r} style={{ flexDirection: 'row', gap: 20 }}>
            {row.map((key, c) =>
              key === '' ? <View key={c} style={{ width: 72 }} /> : (
                <Pressable
                  key={c}
                  accessibilityRole="button"
                  accessibilityLabel={key === 'back' ? t('deleteDigit') : key === 'finger' ? t('useFingerprint') : key}
                  onPress={() => (key === 'finger' ? onFingerprint?.() : press(key))}
                  style={({ pressed }) => ({ width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.primarySoft : key.length === 1 ? colors.glassButton : 'transparent' })}
                >
                  {key === 'back' ? <Icon name="backspace-outline" size={26} />
                    : key === 'finger' ? <Icon name="fingerprint" size={34} tone="primary" />
                    : <Text variant="title">{key}</Text>}
                </Pressable>
              ),
            )}
          </View>
        ))}
      </View>
    </View>
  );
};
