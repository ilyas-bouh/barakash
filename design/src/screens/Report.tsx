import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { CountUp, plainDollars } from '../components/CountUp';
import { Gauge } from '../components/Gauge';
import { DownloadIcon } from '../components/icons';
import { TitleBar, TransactionRow } from '../components/shared';
import { MODES, PERIODS, gauge, transactions, type Mode, type Period } from '../data';

const THUMB = { type: 'spring', stiffness: 380, damping: 30 } as const;

export function ReportHero({ period, onBack }: { period: Period; onBack: () => void }) {
  const [mode, setMode] = useState<Mode>('Spending');
  const reading = gauge[mode][period];
  const caption = mode === 'Spending' ? `${period} Limit` : `${period} Goal`;

  return (
    <>
      <TitleBar title="Financial Report" onBack={onBack}>
        <motion.button type="button" className="icon-button" aria-label="Download report" whileHover={{ y: 2 }} whileTap={{ scale: 0.8 }}>
          <DownloadIcon />
        </motion.button>
      </TitleBar>
      <div className="dial">
        <Gauge reading={reading} />
        <div className="dial-center">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={caption}
              className="dial-caption"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
            >
              {caption}
            </motion.span>
          </AnimatePresence>
          <strong>
            <CountUp value={reading.limit} format={plainDollars} />
          </strong>
          <div className="switch" role="group" aria-label="Show">
            <motion.i initial={false} animate={{ x: mode === 'Spending' ? '100%' : '0%' }} transition={THUMB} />
            {MODES.map((name) => (
              <button key={name} type="button" aria-pressed={mode === name} onClick={() => setMode(name)}>
                {name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

export function ReportSheet({ period, onPeriod }: { period: Period; onPeriod: (period: Period) => void }) {
  return (
    <div className="report-sheet">
      <h2>Financial</h2>
      <div className="chips" role="group" aria-label="Period">
        {PERIODS.map((name) => (
          <span key={name} className="chip-back" />
        ))}
        <motion.i
          initial={false}
          // Each step is one chip width plus the 8pt gap.
          animate={{ x: `calc(${PERIODS.indexOf(period) * 100}% + ${PERIODS.indexOf(period) * 8}px)` }}
          transition={THUMB}
        />
        {PERIODS.map((name, i) => (
          <button key={name} type="button" style={{ gridColumn: i + 1 }} aria-pressed={period === name} onClick={() => onPeriod(name)}>
            {name}
          </button>
        ))}
      </div>
      <hr />
      <div className="scroll" key={period}>
        <ul className="rows">
          {transactions[period].map((item, i) => (
            <TransactionRow key={i} item={item} index={i} badge={42} />
          ))}
        </ul>
      </div>
    </div>
  );
}
