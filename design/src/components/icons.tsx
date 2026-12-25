import { motion } from 'motion/react';
import type { ReactNode } from 'react';

const INK = '#141214';
const POP = { type: 'spring', stiffness: 380, damping: 17 } as const;

/** Outline icon whose filled twin springs out of the middle when its tab is active. */
function TabIcon({ active, outline, filled }: { active: boolean; outline: ReactNode; filled: ReactNode }) {
  return (
    <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {outline}
      <motion.g
        initial={false}
        animate={{ scale: active ? 1 : 0.2, opacity: active ? 1 : 0 }}
        transition={{ ...POP, opacity: { duration: 0.14 } }}
      >
        {filled}
      </motion.g>
    </svg>
  );
}

const HOUSE =
  'M4.6 9.9 10.5 4.7a2.3 2.3 0 0 1 3 0L19.4 9.9a2.3 2.3 0 0 1 .8 1.7v6a2.8 2.8 0 0 1-2.8 2.8H6.6a2.8 2.8 0 0 1-2.8-2.8v-6a2.3 2.3 0 0 1 .8-1.7z';

export function HomeIcon({ active }: { active: boolean }) {
  const smile = 'M8.6 14.2c1.8 2 5 2 6.8 0';
  return (
    <TabIcon
      active={active}
      outline={
        <>
          <path d={HOUSE} />
          <path d={smile} />
        </>
      }
      filled={
        <>
          <path d={HOUSE} fill={INK} />
          <motion.path
            d={smile}
            stroke="#fff"
            strokeWidth="1.6"
            initial={false}
            animate={{ pathLength: active ? 1 : 0 }}
            transition={{ duration: 0.35, delay: active ? 0.14 : 0 }}
          />
        </>
      }
    />
  );
}

function star(cx: number, cy: number, r: number) {
  const q = r * 0.2;
  return `M${cx} ${cy - r}Q${cx + q} ${cy - q} ${cx + r} ${cy}Q${cx + q} ${cy + q} ${cx} ${cy + r}Q${cx - q} ${cy + q} ${cx - r} ${cy}Q${cx - q} ${cy - q} ${cx} ${cy - r}z`;
}

export function SparklesIcon({ active }: { active: boolean }) {
  const big = star(15.2, 9, 6.6);
  const small = star(6.7, 16.8, 4.3);
  return (
    <TabIcon
      active={active}
      outline={
        <>
          <path d={big} />
          <path d={small} />
        </>
      }
      filled={
        <>
          <motion.path d={big} fill={INK} initial={false} animate={{ rotate: active ? 0 : -90 }} transition={POP} />
          <motion.path d={small} fill={INK} initial={false} animate={{ rotate: active ? 0 : 90 }} transition={POP} />
        </>
      }
    />
  );
}

const BARS = [
  { x: 8.8, height: 2.8 },
  { x: 12, height: 7 },
  { x: 15.2, height: 4.8 },
];

export function ChartIcon({ active }: { active: boolean }) {
  return (
    <TabIcon
      active={active}
      outline={
        <>
          <rect x="4.3" y="2.7" width="15.4" height="18.6" rx="3.6" />
          {BARS.map((bar) => (
            <path key={bar.x} d={`M${bar.x} 17v${-bar.height}`} />
          ))}
        </>
      }
      filled={
        <>
          <rect x="4.3" y="2.7" width="15.4" height="18.6" rx="3.6" fill={INK} />
          {BARS.map((bar, i) => (
            <motion.path
              key={bar.x}
              d={`M${bar.x} 17v${-bar.height}`}
              stroke="#fff"
              strokeWidth="1.7"
              initial={false}
              animate={{ pathLength: active ? 1 : 0.05 }}
              transition={{ type: 'spring', stiffness: 260, damping: 13, delay: active ? 0.12 + i * 0.07 : 0 }}
            />
          ))}
        </>
      }
    />
  );
}

const GEAR = `M${Array.from({ length: 90 }, (_, i) => {
  const angle = (i / 90) * Math.PI * 2;
  const r = 8 + 1.05 * Math.cos(6 * angle + Math.PI);
  return `${(12 + r * Math.cos(angle)).toFixed(2)} ${(12 + r * Math.sin(angle)).toFixed(2)}`;
}).join('L')}z`;

export function GearIcon() {
  return (
    <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth="1.25" strokeLinejoin="round" aria-hidden>
      <path d={GEAR} />
      <circle cx="12" cy="12" r="2.7" />
    </svg>
  );
}

export function PlusIcon({ size = 22, strokeWidth = 1.8 }: { size?: number; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" aria-hidden>
      <path d="M12 4.5v15M4.5 12h15" />
    </svg>
  );
}

export function BackIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M20 12H4.5M11 5l-7 7 7 7" />
    </svg>
  );
}

export function DownloadIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3v11.5M7.5 10.5l4.5 4.3 4.5-4.3M3 14.5v2.7A3.3 3.3 0 0 0 6.3 20.5h11.4a3.3 3.3 0 0 0 3.3-3.3v-2.7" />
    </svg>
  );
}

export function PinIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <g transform="rotate(42 12 12)">
        <path d="M8 2.5h8a1 1 0 0 1 .7 1.7L15.3 5.6v5l3 2.7c.7.7.3 1.9-.7 1.9H6.4c-1 0-1.4-1.2-.7-1.9l3-2.7v-5L7.3 4.2A1 1 0 0 1 8 2.5z" />
        <path d="M11.1 15h1.8l-.5 7.2a.4.4 0 0 1-.8 0z" />
      </g>
    </svg>
  );
}

export function TrendIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <path d="M2 10l7.6-7.6M3.3 2h6.7v6.7" />
    </svg>
  );
}
