import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import type { Transaction } from '../data';
import { BrandBadge } from './art';
import { BackIcon, TrendIcon } from './icons';

/** Entrance used by every list: rise and fade, one item after another. */
export const rise = (index: number, base = 0.08) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { type: 'spring' as const, stiffness: 210, damping: 24, delay: base + index * 0.055 },
});

export function TitleBar({ title, onBack, children }: { title: string; onBack: () => void; children?: ReactNode }) {
  return (
    <div className="title-bar">
      <motion.button type="button" className="icon-button" aria-label="Back to home" whileHover={{ x: -3 }} whileTap={{ scale: 0.8 }} onClick={onBack}>
        <BackIcon />
      </motion.button>
      <h1>{title}</h1>
      <span className="title-end">{children}</span>
    </div>
  );
}

export function TrendChip({ children }: { children: string }) {
  return (
    <span className="trend">
      {children}
      <TrendIcon />
    </span>
  );
}

export function TransactionRow({ item, index, badge }: { item: Transaction; index: number; badge: number }) {
  return (
    <motion.li className="row" {...rise(index, 0.15)}>
      <BrandBadge brand={item.brand} size={badge} />
      <span className="row-text">
        <b>{item.title}</b>
        <span>{item.detail}</span>
      </span>
      <span className="row-amount">{item.amount}</span>
    </motion.li>
  );
}
