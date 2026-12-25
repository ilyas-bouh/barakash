import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { I18nManager } from 'react-native';
import { useColors } from './theme';
import type { Tone } from './Text';

export type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

const MIRRORED = new Set<string>(['chevron-right', 'chevron-left', 'arrow-right', 'arrow-left', 'swap-horizontal']);

export const Icon = ({ name, size = 22, tone = 'ink', color }: { name: string; size?: number; tone?: Tone; color?: string }) => {
  const colors = useColors();
  const known = name in MaterialCommunityIcons.glyphMap ? (name as IconName) : 'help-circle-outline';
  return (
    <MaterialCommunityIcons
      name={known}
      size={size}
      color={color ?? colors[tone]}
      style={I18nManager.isRTL && MIRRORED.has(name) ? { transform: [{ scaleX: -1 }] } : undefined}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
};

/** Icons offered for accounts, categories and jars. */
export const PICKER_ICONS: IconName[] = [
  'cash', 'wallet-outline', 'bank-outline', 'piggy-bank-outline', 'credit-card-outline', 'briefcase-outline',
  'cart-outline', 'silverware-fork-knife', 'coffee-outline', 'bus', 'car-outline', 'gas-station-outline',
  'airplane', 'home-outline', 'lightning-bolt-outline', 'water-outline', 'wifi', 'cellphone',
  'heart-pulse', 'pill', 'school-outline', 'book-open-variant', 'account-group-outline', 'baby-carriage',
  'shopping-outline', 'tshirt-crew-outline', 'gift-outline', 'hand-heart-outline', 'mosque', 'star-crescent',
  'sheep', 'wrench-outline', 'tools', 'sofa-outline', 'laptop', 'gamepad-variant-outline',
  'music', 'movie-open-outline', 'dumbbell', 'paw-outline', 'calendar-sync-outline', 'store-outline',
  'ring', 'shield-check-outline', 'plus-circle-outline', 'dots-horizontal',
];
