import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { useApp, useSettings } from '@/core/app';
import type { FormatOptions } from '@/core/money/money';
import { fontFor, type, useColors, type Palette, type TextVariant, type Weight } from './theme';

export type Tone = 'ink' | 'muted' | 'primary' | 'onPrimary' | 'attention' | 'danger' | 'success' | 'heroMuted' | 'figure';

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  tone?: Tone;
  weight?: Weight;
  center?: boolean;
}

export const Text = ({ variant = 'body', tone = 'ink', weight, center, style, ...rest }: TextProps) => {
  const colors = useColors();
  const arabic = useSettings().language === 'ar';
  const { fontSize, lineHeight, letterSpacing, weight: base } = type[variant];
  return (
    <RNText
      maxFontSizeMultiplier={variant === 'hero' ? 1.3 : 1.8}
      style={[
        {
          // Arabic letters join up, so spacing would break the words.
          fontSize, lineHeight, letterSpacing: arabic ? 0 : letterSpacing, fontFamily: fontFor(weight ?? base, arabic),
          color: colors[tone satisfies keyof Palette], textAlign: center ? 'center' : 'start',
        },
        style,
      ]}
      {...rest}
    />
  );
};

export const Money = ({ minor, options, ...rest }: TextProps & { minor: number; options?: FormatOptions }) => {
  const { money } = useApp();
  return (
    <Text {...rest} style={[{ fontVariant: ['tabular-nums'] }, rest.style]}>
      {money(minor, options)}
    </Text>
  );
};
