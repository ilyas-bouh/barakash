import { motion, useAnimationControls, useReducedMotion, useSpring, useTransform, useVelocity } from 'motion/react';
import { useEffect, type ReactNode } from 'react';
import type { ScreenId } from './AppView';
import { ChartIcon, GearIcon, HomeIcon, PlusIcon, SparklesIcon } from './icons';

/** Centre of each tab, in points from the middle of the bar. */
const TAB_X: Record<ScreenId, number> = { home: -114.5, goals: -62, report: 62 };
const SETTINGS_X = 114.5;

export function TabBar({ screen, onSelect }: { screen: ScreenId; onSelect: (screen: ScreenId) => void }) {
  const reduced = useReducedMotion();

  // A drop of colour that runs to the new tab, stretching with its own speed.
  // It is only visible while moving, so the bar rests exactly as designed.
  const x = useSpring(TAB_X[screen], { stiffness: 230, damping: 25 });
  const speed = useTransform(useVelocity(x), (v) => Math.min(1, Math.abs(v) / 900));
  const scaleX = useTransform(speed, [0, 1], [1, 1.55]);
  const scaleY = useTransform(speed, [0, 1], [1, 0.8]);
  const opacity = useTransform(speed, [0, 0.35], [0, 1]);

  useEffect(() => {
    if (reduced) x.jump(TAB_X[screen]);
    else x.set(TAB_X[screen]);
  }, [reduced, screen, x]);

  const gear = useAnimationControls();
  const add = useAnimationControls();

  return (
    <nav className="tab-bar" aria-label="Main">
      <span className="tab-disc" style={{ left: `calc(50% + ${TAB_X.home}px)` }} />
      <span className="tab-disc" style={{ left: `calc(50% + ${TAB_X.goals}px)` }} />
      <span className="tab-disc" style={{ left: `calc(50% + ${TAB_X.report}px)` }} />
      <span className="tab-disc" style={{ left: `calc(50% + ${SETTINGS_X}px)` }} />
      <motion.span className="tab-drop" style={{ x, scaleX, scaleY, opacity }} aria-hidden />

      <Tab label="Home" x={TAB_X.home} current={screen === 'home'} onClick={() => onSelect('home')}>
        <HomeIcon active={screen === 'home'} />
      </Tab>
      <Tab label="Goals and budget" x={TAB_X.goals} current={screen === 'goals'} onClick={() => onSelect('goals')}>
        <SparklesIcon active={screen === 'goals'} />
      </Tab>
      <motion.button
        type="button"
        className="tab-add"
        aria-label="Add"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.88 }}
        transition={{ type: 'spring', stiffness: 420, damping: 15 }}
        onClick={() => {
          add.set({ rotate: 0 });
          void add.start({ rotate: 180, transition: { type: 'spring', stiffness: 170, damping: 13 } });
        }}
      >
        <motion.span animate={add}>
          <PlusIcon size={25} strokeWidth={1.7} />
        </motion.span>
      </motion.button>
      <Tab label="Financial report" x={TAB_X.report} current={screen === 'report'} onClick={() => onSelect('report')}>
        <ChartIcon active={screen === 'report'} />
      </Tab>
      <Tab
        label="Settings"
        x={SETTINGS_X}
        onClick={() => {
          gear.set({ rotate: 0 });
          void gear.start({ rotate: 120, transition: { type: 'spring', stiffness: 130, damping: 12 } });
        }}
      >
        <motion.span animate={gear}>
          <GearIcon />
        </motion.span>
      </Tab>
    </nav>
  );
}

function Tab(props: { label: string; x: number; current?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <motion.button
      type="button"
      className="tab"
      style={{ left: `calc(50% + ${props.x - 26.5}px)` }}
      aria-label={props.label}
      aria-current={props.current ? 'page' : undefined}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.84 }}
      transition={{ type: 'spring', stiffness: 460, damping: 16 }}
      onClick={props.onClick}
    >
      {props.children}
    </motion.button>
  );
}
