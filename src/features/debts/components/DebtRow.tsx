import { useApp } from '@/core/app';
import { go } from '@/core/routes';
import { Row, Tile } from '@/ui';
import type { DebtWithPaid } from '../data/debts';

export const DebtRow = ({ debt }: { debt: DebtWithPaid }) => {
  const { t, money, date, today } = useApp();
  const settled = debt.remaining <= 0;
  const late = !settled && debt.dueDate !== null && debt.dueDate < today;
  const note = settled ? t('settled') : late ? t('overdueSince', { date: date(debt.dueDate!, 'short') })
    : debt.dueDate ? t('dueOn', { date: date(debt.dueDate, 'short') }) : t('noDueDate');
  return (
    <Row
      leading={<Tile size={42} icon={debt.direction === 'owed_to_me' ? 'account-arrow-left-outline' : 'account-arrow-right-outline'} color={debt.direction === 'owed_to_me' ? '#2F8F6B' : '#C8553D'} />}
      title={debt.person}
      subtitle={note}
      subtitleTone={late ? 'danger' : settled ? 'success' : 'muted'}
      value={money(settled ? debt.amountMinor : debt.remaining, { trim: true })}
      onPress={() => go(`/debt/${debt.id}`)}
    />
  );
};
