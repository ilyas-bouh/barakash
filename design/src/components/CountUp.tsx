import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

interface Props {
  value: number;
  /** Turns the running number into text, such as "$10,242". */
  format: (value: number) => string;
  delay?: number;
  duration?: number;
}

export const dollars = (value: number) => `$${Math.round(value).toLocaleString('en-US')}`;
export const plainDollars = (value: number) => `$${Math.round(value)}`;

/** Runs from the number it last showed to the new one, starting at zero. */
export function CountUp({ value, format, delay = 0, duration = 1.1 }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const reduced = useReducedMotion();
  // Kept constant so React never overwrites the text while it is running.
  const [initialText] = useState(() => format(0));

  useEffect(() => {
    const write = (v: number) => {
      shown.current = v;
      if (ref.current) ref.current.textContent = format(v);
    };
    if (reduced) return write(value);
    const run = animate(shown.current, value, { delay, duration, ease: [0.16, 1, 0.3, 1], onUpdate: write });
    return () => run.stop();
  }, [value, format, delay, duration, reduced]);

  return (
    <span ref={ref} className="count">
      {initialText}
    </span>
  );
}
