import { motion } from 'motion/react';
import { ArtTile } from '../components/art';
import { PlusIcon } from '../components/icons';
import { TitleBar, TrendChip, rise } from '../components/shared';
import { budgets, goals } from '../data';

export function GoalsHero({ onBack }: { onBack: () => void }) {
  return <TitleBar title="Goals & Budget" onBack={onBack} />;
}

export function GoalsSheet() {
  return (
    <div className="scroll goals-sheet">
      <SectionHeading title="My Goals" action="Add a goal" />
      {goals.map((goal, i) => (
        <motion.article key={goal.name} className="goal" {...rise(i)}>
          <ArtTile art={goal.art} outlined />
          <div>
            <h3>
              {goal.name}
              {goal.tag && <span className="tag">{goal.tag}</span>}
            </h3>
            <p className="goal-amount">
              {goal.amount}
              {goal.trend && <TrendChip>{goal.trend}</TrendChip>}
            </p>
            <Progress fill={goal.fill} end="dot" delay={0.2 + i * 0.12} />
            <p className="goal-range">
              <span>{goal.start}</span>
              <span>{goal.end}</span>
            </p>
          </div>
          {goal.divider && <hr className={i === 1 ? 'fade-start' : undefined} />}
        </motion.article>
      ))}
      <SectionHeading title="Budgeting" action="Add a budget" />
      {budgets.map((item, i) => (
        <motion.article key={item.name} className="goal goal-budget" {...rise(i + goals.length)}>
          <ArtTile art={item.art} outlined />
          <div>
            <h3>{item.name}</h3>
            <p className="goal-amount">{item.amount}</p>
            <Progress fill={item.fill} end="line" delay={0.5 + i * 0.12} />
            <p className="goal-range">
              <span className="muted">
                You have about <b>{item.left}</b>
              </span>
              <span>{item.end}</span>
            </p>
          </div>
          {item.divider && <hr />}
        </motion.article>
      ))}
    </div>
  );
}

function SectionHeading({ title, action }: { title: string; action: string }) {
  return (
    <div className="heading">
      <h2>{title}</h2>
      <motion.button type="button" className="icon-button" aria-label={action} whileHover={{ rotate: 90 }} whileTap={{ scale: 0.75 }}>
        <PlusIcon />
      </motion.button>
    </div>
  );
}

/** Goals end in a round knob; budgets end in an upright marker. */
function Progress({ fill, end, delay }: { fill: number; end: 'dot' | 'line'; delay: number }) {
  return (
    <div className={`progress progress-${end}`} aria-hidden>
      <motion.div
        initial={{ width: '0%' }}
        animate={{ width: `${fill * 100}%` }}
        transition={{ type: 'spring', stiffness: 55, damping: 12, delay }}
      >
        <motion.i
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 12, delay: delay + 0.35 }}
        />
      </motion.div>
    </div>
  );
}
