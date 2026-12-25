import { motion } from 'motion/react';
import { useState } from 'react';
import { ArtTile, Portrait } from '../components/art';
import { BudgetRing } from '../components/BudgetRing';
import { CountUp, dollars } from '../components/CountUp';
import { PinIcon } from '../components/icons';
import { TransactionRow, TrendChip, rise } from '../components/shared';
import { useDragScroll } from '../components/useDragScroll';
import { accounts, activity, budget, type Account } from '../data';

export function HomeHero() {
  const scroller = useDragScroll();
  return (
    <>
      <div className="greeting">
        <div>
          <p>Hi! How are you?</p>
          <h1>Rafie Rohmat</h1>
        </div>
        <motion.span className="avatar" whileHover={{ scale: 1.08, rotate: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 12 }}>
          <Portrait who="owner" size={32} />
        </motion.span>
      </div>
      <div className="accounts" ref={scroller}>
        {accounts.map((account, i) => (
          <AccountCard key={account.name} account={account} index={i} />
        ))}
      </div>
    </>
  );
}

function AccountCard({ account, index }: { account: Account; index: number }) {
  const [pinned, setPinned] = useState(account.pinned ?? false);
  return (
    <motion.article
      className="account"
      initial={{ opacity: 0, x: 60 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: 'spring', stiffness: 150, damping: 20, delay: 0.1 + index * 0.08 }}
    >
      <div className="account-top">
        <ArtTile art={account.art} />
        <motion.button
          type="button"
          className="pin"
          aria-label={`Pin ${account.name}`}
          aria-pressed={pinned}
          initial={false}
          animate={{ rotate: pinned ? 0 : 14, color: pinned ? '#ffffff' : '#a39398' }}
          whileTap={{ scale: 0.7 }}
          transition={{ type: 'spring', stiffness: 400, damping: 14 }}
          onClick={() => setPinned(!pinned)}
        >
          <PinIcon />
        </motion.button>
      </div>
      <h2>{account.name}</h2>
      <p className="account-amount">
        <CountUp value={account.amount} format={dollars} delay={0.2 + index * 0.08} />
        {account.trend && <TrendChip>{account.trend}</TrendChip>}
      </p>
      <div className="account-actions">
        {account.shared && (
          <span className="faces">
            <span>
              <Portrait who="partner" size={17} />
            </span>
            <span>
              <Portrait who="owner" size={17} />
            </span>
          </span>
        )}
        <motion.button type="button" whileTap={{ scale: 0.94 }}>
          {account.action}
        </motion.button>
      </div>
    </motion.article>
  );
}

export function HomeSheet({ onAnalytics }: { onAnalytics: () => void }) {
  const [active, setActive] = useState<string | null>(null);
  return (
    <div className="scroll home-sheet">
      <div className="heading">
        <h2>Budgeting</h2>
        <button type="button" className="text-link" onClick={onAnalytics}>
          View Analytics
        </button>
      </div>
      <div className="budgeting">
        <BudgetRing active={active} onActive={setActive} />
        <ul className="legend">
          {budget.map((slice, i) => (
            <motion.li key={slice.name} {...rise(i, 0.35)}>
              <button
                type="button"
                data-dimmed={active !== null && active !== slice.name}
                onPointerEnter={() => setActive(slice.name)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(slice.name)}
                onBlur={() => setActive(null)}
              >
                <motion.i style={{ background: slice.dot }} initial={false} animate={{ scale: active === slice.name ? 1.4 : 1 }} />
                <b>{slice.name}</b>
                <span>${slice.amount}</span>
              </button>
            </motion.li>
          ))}
        </ul>
      </div>
      <hr />
      <div className="heading">
        <h2>Activity</h2>
        <button type="button" className="text-link" onClick={onAnalytics}>
          View Analytics
        </button>
      </div>
      <ul className="rows">
        {activity.map((item, i) => (
          <TransactionRow key={i} item={item} index={i} badge={51} />
        ))}
      </ul>
    </div>
  );
}
