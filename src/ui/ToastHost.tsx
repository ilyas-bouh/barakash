import { useEffect } from 'react';
import { AccessibilityInfo, Pressable } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hideToast, useUi } from '@/core/store';
import { Icon } from './Icon';
import { Text } from './Text';
import { radius, space, useColors } from './theme';

export const ToastHost = () => {
  const toast = useUi((s) => s.toast);
  const colors = useColors();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!toast) return;
    AccessibilityInfo.announceForAccessibility(toast.message);
    const timer = setTimeout(() => hideToast(toast.id), toast.action || toast.tone !== 'default' ? 6000 : 3500);
    return () => clearTimeout(timer);
  }, [toast]);
  if (!toast) return null;
  return (
    <Animated.View
      key={toast.id}
      entering={FadeInDown.duration(220)}
      exiting={FadeOutDown.duration(160)}
      style={{
        position: 'absolute', left: space.lg, right: space.lg, bottom: insets.bottom + 100, flexDirection: 'row', alignItems: 'center',
        gap: space.md, padding: space.lg, borderRadius: radius.lg, backgroundColor: colors.ink, elevation: 6,
      }}
    >
      {toast.tone !== 'default' && <Icon name="alert-outline" color={colors.bg} />}
      <Text variant="label" style={{ flex: 1, color: colors.bg }}>{toast.message}</Text>
      {toast.action && (
        <Pressable accessibilityRole="button" hitSlop={14} onPress={() => { toast.action?.run(); hideToast(toast.id); }}>
          <Text variant="strong" style={{ color: colors.bg, textDecorationLine: 'underline' }}>{toast.action.label}</Text>
        </Pressable>
      )}
    </Animated.View>
  );
};
