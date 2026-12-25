import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { useApp } from '@/core/app';
import type { FormatOptions } from '@/core/money/money';
import { Money, type TextProps } from './Text';

const DURATION = 900;

/** An amount that runs from the figure it last showed to the new one, starting at zero. */
export const CountUp = ({ minor, options, ...rest }: TextProps & { minor: number; options?: FormatOptions }) => {
  const { money, currency } = useApp();
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (reduced) return;
    const from = last.current;
    const unit = 10 ** currency.exponent;
    const start = Date.now();
    let frame = 0;
    const step = () => {
      const progress = Math.min(1, (Date.now() - start) / DURATION);
      const value = from + (minor - from) * (1 - (1 - progress) ** 4);
      // Whole units while it runs, so the decimals do not flicker.
      last.current = progress === 1 ? minor : Math.round(value / unit) * unit;
      setShown(last.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [minor, reduced, currency.exponent]);
  return <Money {...rest} minor={reduced ? minor : shown} options={options} accessibilityLabel={money(minor, options)} />;
};
