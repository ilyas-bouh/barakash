import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'motion/react';
import { useEffect, type ReactNode } from 'react';
import { budget, monthlyBudget, type BudgetSlice } from '../data';
import { CountUp, dollars } from './CountUp';

const RADIUS = 72.7;
const THICKNESS = 24.5;
/** Degrees a round cap adds past the end of its arc, plus half the gap between slices. */
const CAP = ((THICKNESS / 2 / RADIUS) * 180) / Math.PI + 0.35;

function point(angle: number, radius = RADIUS) {
  const a = (angle * Math.PI) / 180;
  return [Math.sin(a) * radius, -Math.cos(a) * radius] as const;
}

function arc(from: number, to: number) {
  const [x1, y1] = point(from);
  const [x2, y2] = point(to);
  return `M${x1} ${y1}A${RADIUS} ${RADIUS} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`;
}

/** Icon near the start of each slice, with the angle it sits at. */
const ICONS: Record<string, { at: number; art: ReactNode }> = {
  Shopping: {
    at: 11,
    art: (
      <g transform="rotate(11)">
        <rect x="-4.3" y="-4.3" width="8.6" height="8.6" rx="2" fill="#fff" />
        <path d="M-1.9-1.7a1.9 1.9 0 0 0 3.8 0" stroke="#5b2966" strokeWidth="1" fill="none" strokeLinecap="round" />
      </g>
    ),
  },
  Health: {
    at: 164.5,
    art: <path transform="rotate(-15)" d="M-1.5-4.2C-4.5-4.5-5.3-1-4.3 1.6-3.5 3.8-1.5 4.8.3 4.4 3 4 4.7 2 4.7-.4 4.7-2 3.5-2.8 2.3-2.3 1.2-1.9 1.2-.7.3-.7-.8-.7.2-4-1.5-4.2z" fill="#fff" />,
  },
  Invest: {
    at: 254.7,
    art: (
      <g transform="rotate(76)">
        <rect x="-3.6" y="-4.6" width="7.2" height="9.2" rx="1.7" fill="#fff" />
        <path d="M0-2.2v4.4" stroke="#a280a1" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    ),
  },
  Tax: {
    at: 313.5,
    art: (
      <g transform="rotate(-8)">
        <rect x="-4.6" y="-3.7" width="9.2" height="7.4" rx="1.7" fill="#2f1f2d" />
        <path d="M-2.4-1.2h4.8M-2.4 1.2h4.8" stroke="#d3cad4" strokeWidth=".9" />
      </g>
    ),
  },
  Charity: {
    at: 342,
    art: (
      <g fill="#2f1f2d">
        <circle cx="-2.1" cy="-2.5" r="1.7" />
        <circle cx="2.2" cy="-2.5" r="1.7" />
        <rect x="-4.6" y=".2" width="4.3" height="3.7" rx="1.7" />
        <rect x=".5" y=".2" width="4.3" height="3.7" rx="1.7" />
      </g>
    ),
  },
};

interface Props {
  active: string | null;
  onActive: (name: string | null) => void;
}

/** The monthly budget donut. One sweep draws every slice, and its marks pop as it passes. */
export function BudgetRing({ active, onActive }: Props) {
  const reduced = useReducedMotion();
  const sweep = useMotionValue(0);

  useEffect(() => {
    if (reduced) {
      sweep.set(380);
      return;
    }
    const run = animate(sweep, 380, { duration: 1.7, delay: 0.25, ease: [0.45, 0.05, 0.15, 1] });
    return () => run.stop();
  }, [reduced, sweep]);

  const selected = budget.find((slice) => slice.name === active);

  return (
    <div className="ring">
      <svg viewBox="-90 -90 180 180" role="img" aria-label={`Monthly budget ${dollars(monthlyBudget)}, split by category`}>
        <defs>
          <filter id="ring-soft" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.6" />
          </filter>
          {budget.map((slice) => {
            const [x1, y1] = point(slice.from);
            const [x2, y2] = point(slice.to === 360 ? 359 : slice.to);
            return (
              <linearGradient key={slice.name} id={`ring-${slice.name}`} gradientUnits="userSpaceOnUse" {...{ x1, y1, x2, y2 }}>
                <stop offset="0" stopColor={slice.gradient[0]} />
                <stop offset="1" stopColor={slice.gradient[1]} />
              </linearGradient>
            );
          })}
        </defs>
        <circle r="59" fill="#efefef" />
        <circle r="53" cy="-3" fill="#fff" filter="url(#ring-soft)" />
        <circle r="50" cy="-2" fill="#fff" />
        {budget.map((slice) => (
          <Slice
            key={slice.name}
            slice={slice}
            sweep={sweep}
            active={active === slice.name}
            dimmed={active !== null && active !== slice.name}
            onActive={onActive}
          />
        ))}
      </svg>
      <div className="ring-center" aria-hidden>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={selected?.name ?? 'total'}
            className="ring-caption"
            initial={{ opacity: 0, y: 7 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -7 }}
            transition={{ duration: 0.2 }}
          >
            {selected?.name ?? 'Monthly Budget'}
          </motion.span>
        </AnimatePresence>
        <strong>
          <CountUp value={selected?.amount ?? monthlyBudget} format={dollars} duration={selected ? 0.5 : 1.5} />
        </strong>
      </div>
    </div>
  );
}

function Slice(props: {
  slice: BudgetSlice;
  sweep: MotionValue<number>;
  active: boolean;
  dimmed: boolean;
  onActive: (name: string | null) => void;
}) {
  const { slice, sweep, active, dimmed, onActive } = props;
  const start = slice.from + CAP;
  const end = slice.to - CAP;
  const d = useTransform(sweep, (s) => arc(start, Math.max(start + 0.01, Math.min(end, s))));
  const shown = useTransform(sweep, [slice.from, slice.from + 6], [0, 1]);

  // Text on the ring reads counter-clockwise, as it does in the reference.
  const labelAt = slice.to - (slice.name === 'Health' ? 16 : 18);
  const icon = ICONS[slice.name];

  return (
    <motion.g
      initial={false}
      animate={{ opacity: dimmed ? 0.35 : 1 }}
      onPointerEnter={() => onActive(slice.name)}
      onPointerLeave={() => onActive(null)}
    >
      <motion.path
        d={d}
        fill="none"
        stroke={`url(#ring-${slice.name})`}
        strokeLinecap="round"
        style={{ opacity: shown }}
        initial={false}
        animate={{ strokeWidth: active ? THICKNESS + 5 : THICKNESS }}
        transition={{ type: 'spring', stiffness: 420, damping: 18 }}
      />
      <Mark at={icon.at} sweep={sweep}>
        {icon.art}
      </Mark>
      {slice.ringLabel && (
        <Mark at={labelAt} sweep={sweep}>
          <text className="ring-label" textAnchor="middle" dominantBaseline="central" transform={`rotate(${labelAt - 180})`}>
            {slice.ringLabel}
          </text>
        </Mark>
      )}
    </motion.g>
  );
}

/** Places a mark on the ring and pops it in just after the sweep passes it. */
function Mark({ at, sweep, children }: { at: number; sweep: MotionValue<number>; children: ReactNode }) {
  const [x, y] = point(at);
  const progress = useTransform(sweep, [at, at + 9, at + 18], [0, 1.25, 1]);
  const opacity = useTransform(sweep, [at, at + 6], [0, 1]);
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <motion.g style={{ scale: progress, opacity }}>{children}</motion.g>
    </g>
  );
}
