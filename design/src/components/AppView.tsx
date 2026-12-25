import { AnimatePresence, motion, type Variants } from 'motion/react';
import { useState } from 'react';
import { GoalsHero, GoalsSheet } from '../screens/Goals';
import { HomeHero, HomeSheet } from '../screens/Home';
import { ReportHero, ReportSheet } from '../screens/Report';
import type { Period } from '../data';
import { HeroGradient } from './HeroGradient';
import { TabBar } from './TabBar';

export type ScreenId = 'home' | 'goals' | 'report';

const ORDER: ScreenId[] = ['home', 'goals', 'report'];

/** Where the white sheet rests on each screen, in points from the screen top. */
const SHEET_TOP: Record<ScreenId, number> = { home: 317, goals: 109, report: 382 };

/** Space the status bar takes in the framed phone and does not need in a browser. */
const STATUS_BAR = 38;

const slide = (distance: number): Variants => ({
  enter: (direction: number) => ({ opacity: 0, x: direction * distance }),
  rest: {
    opacity: 1,
    x: 0,
    transition: { type: 'spring', stiffness: 210, damping: 26, opacity: { duration: 0.24, delay: 0.07 } },
  },
  leave: (direction: number) => ({
    opacity: 0,
    x: direction * -distance,
    pointerEvents: 'none',
    transition: { duration: 0.2, ease: 'easeIn', opacity: { duration: 0.12 } },
  }),
});
const heroSlide = slide(90);
const sheetSlide = slide(46);

export function AppView({ initial, framed }: { initial: ScreenId; framed: boolean }) {
  const [{ screen, direction }, setNav] = useState({ screen: initial, direction: 0 });
  const [period, setPeriod] = useState<Period>('Monthly');

  const go = (next: ScreenId) =>
    setNav((nav) =>
      nav.screen === next
        ? nav
        : { screen: next, direction: Math.sign(ORDER.indexOf(next) - ORDER.indexOf(nav.screen)) },
    );

  const lift = framed ? 0 : STATUS_BAR;
  const sheetTop = SHEET_TOP[screen] - lift;

  return (
    <div className="app">
      <HeroGradient surgeKey={screen} />

      <div className="hero" style={{ top: -lift }}>
        <AnimatePresence initial={false} custom={direction}>
          <motion.header
            key={screen}
            className="hero-page"
            custom={direction}
            variants={heroSlide}
            initial="enter"
            animate="rest"
            exit="leave"
          >
            {screen === 'home' && <HomeHero />}
            {screen === 'goals' && <GoalsHero onBack={() => go('home')} />}
            {screen === 'report' && <ReportHero period={period} onBack={() => go('home')} />}
          </motion.header>
        </AnimatePresence>
      </div>

      {/* One sheet serves every screen, so it glides between resting heights. */}
      <motion.section
        className="sheet"
        initial={{ y: sheetTop + 90 }}
        animate={{ y: sheetTop }}
        transition={{ type: 'spring', stiffness: 170, damping: 23 }}
      >
        <motion.i
          className="grabber"
          initial={false}
          animate={{ opacity: screen === 'home' ? 0 : 1, scaleX: screen === 'home' ? 0.3 : 1 }}
        />
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={screen}
            className="sheet-page"
            style={{ height: `calc(100% - ${sheetTop}px)` }}
            custom={direction}
            variants={sheetSlide}
            initial="enter"
            animate="rest"
            exit="leave"
          >
            {screen === 'home' && <HomeSheet onAnalytics={() => go('report')} />}
            {screen === 'goals' && <GoalsSheet />}
            {screen === 'report' && <ReportSheet period={period} onPeriod={setPeriod} />}
          </motion.div>
        </AnimatePresence>
      </motion.section>

      <TabBar screen={screen} onSelect={go} />
    </div>
  );
}
