import { MotionConfig, motion } from 'motion/react';
import { useSyncExternalStore } from 'react';
import { AppView, type ScreenId } from './components/AppView';
import { Phone } from './components/Phone';

/** Stage sizes in points. A phone is 405 x 864 including its bezel. */
/** How far the outer phones hang below the middle one. */
const DROP = 66;
/** Below this width the phone layout shrinks instead of reflowing. */
const NARROWEST = 372;

const TRIO = { width: 1430, height: 996 };
const SINGLE = { width: 450, height: 910 };

const TRIO_PHONES: { screen: ScreenId; drop: number }[] = [
  { screen: 'home', drop: DROP },
  { screen: 'report', drop: 0 },
  { screen: 'goals', drop: DROP },
];

function subscribe(onChange: () => void) {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
}

function useViewport() {
  const width = useSyncExternalStore(subscribe, () => window.innerWidth);
  const height = useSyncExternalStore(subscribe, () => window.innerHeight);
  return { width, height };
}

export function App() {
  const { width, height } = useViewport();

  // On a real phone the browser is the frame, so the app fills it.
  if (width < 600) {
    return (
      <MotionConfig reducedMotion="user">
        <main className="bare" style={{ zoom: Math.min(1, width / NARROWEST) }}>
          <AppView initial="home" framed={false} />
        </main>
      </MotionConfig>
    );
  }

  const trio = width >= 900;
  const stage = trio ? TRIO : SINGLE;
  const scale = Math.min(1, width / stage.width, height / stage.height);
  const phones = trio ? TRIO_PHONES : [{ screen: 'home' as const, drop: 0 }];

  return (
    <MotionConfig reducedMotion="user">
      <main className="studio">
        <div className="stage" style={{ transform: `translate(-50%, -50%) scale(${scale})`, paddingBottom: trio ? DROP : 0 }}>
          {phones.map(({ screen, drop }, i) => (
            <motion.div
              key={screen}
              initial={{ opacity: 0, y: drop + 70 }}
              animate={{ opacity: 1, y: drop }}
              transition={{ type: 'spring', stiffness: 70, damping: 16, delay: i * 0.1 }}
            >
              <Phone>
                <AppView initial={screen} framed />
              </Phone>
            </motion.div>
          ))}
        </div>
      </main>
    </MotionConfig>
  );
}
