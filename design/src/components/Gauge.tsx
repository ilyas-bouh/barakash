import { motion, useMotionValueEvent, useReducedMotion, useSpring, useTransform, type MotionValue } from 'motion/react';
import { useEffect, useRef } from 'react';
import type { GaugeReading } from '../data';

const TICKS = 51;
const REACH = 111.5;
const OUTER = 174;
const LENGTH = 44;

const angleOf = (fill: number) => -REACH + Math.max(0, Math.min(1, fill)) * REACH * 2;

/** Lit ticks run from white at the ends to pale lilac at the crown. */
function litColor(angle: number) {
  const crown = Math.max(0, Math.cos((angle * Math.PI) / 180));
  return `rgb(${255 - crown * 5} ${255 - crown * 27} 255)`;
}

/**
 * The half-dial on the report. A single spring drives the needle, the ticks and
 * the figure on the badge, so they always agree while it moves.
 */
export function Gauge({ reading }: { reading: GaugeReading }) {
  const reduced = useReducedMotion();
  const target = angleOf(reading.fill);
  const angle = useSpring(-REACH, { stiffness: 42, damping: 9.5 });
  const needle = useRef<SVGGElement>(null);
  const badge = useRef<SVGTextElement>(null);

  useEffect(() => {
    if (reduced) {
      angle.jump(target);
      return;
    }
    // On first view, let the ticks finish growing before the needle sweeps.
    const wait = setTimeout(() => angle.set(target), angle.get() === -REACH ? 380 : 0);
    return () => clearTimeout(wait);
  }, [angle, reduced, target]);

  const paint = (a: number) => {
    needle.current?.setAttribute('transform', `rotate(${a})`);
    if (badge.current) {
      const share = (a + REACH) / (target + REACH);
      badge.current.textContent = `$${Math.max(0, Math.round(reading.value * share))}`;
    }
  };
  useMotionValueEvent(angle, 'change', paint);
  // A new reading can share the old angle, so repaint the figure with it too.
  useEffect(() => paint(angle.get()));

  return (
    <svg className="gauge" viewBox="0 0 393 382" role="img" aria-label={`$${reading.value} of $${reading.limit}`}>
      <defs>
        <linearGradient id="gauge-line" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".8" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="gauge-needle" gradientUnits="userSpaceOnUse" x1="0" y1="-180" x2="0" y2="-88">
          <stop offset="0" stopColor="#0d0a0d" />
          <stop offset=".55" stopColor="#0d0a0d" stopOpacity=".75" />
          <stop offset="1" stopColor="#0d0a0d" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform="translate(196.5 304)">
        <path d="M-123.5 0A123.5 123.5 0 0 1 123.5 0" fill="none" stroke="url(#gauge-line)" />
        {Array.from({ length: TICKS }, (_, i) => (
          <Tick key={i} index={i} angle={angle} />
        ))}
        <g ref={needle} transform={`rotate(${-REACH})`}>
          <rect x="-.75" y="-180" width="1.5" height="92" fill="url(#gauge-needle)" />
          <motion.g
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.3 }}
          >
            <rect x="-26.5" y="-207.5" width="53" height="28" rx="14" fill="#0d0a0d" />
            <text ref={badge} className="gauge-badge" y="-193" textAnchor="middle" dominantBaseline="central" />
          </motion.g>
        </g>
      </g>
    </svg>
  );
}

function Tick({ index, angle }: { index: number; angle: MotionValue<number> }) {
  const at = -REACH + (index / (TICKS - 1)) * REACH * 2;
  const lit = useTransform(angle, [at - 1, at + 3], [0, 1]);
  const shape = { x: -4.4, y: -OUTER, width: 8.8, height: LENGTH, rx: 4.4 };
  return (
    <g transform={`rotate(${at})`}>
      <g className="tick" style={{ animationDelay: `${index * 11}ms` }}>
        <rect {...shape} fill="#fff" opacity=".24" />
        <motion.rect {...shape} fill={litColor(at)} style={{ opacity: lit }} />
      </g>
    </g>
  );
}
