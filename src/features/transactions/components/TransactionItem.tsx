import { useApp } from '@/core/app';
import type { StringKey } from '@/core/i18n/translate';
import { go } from '@/core/routes';
import { Row, Tile, useColors, type Tone } from '@/ui';
import type { TransactionRow } from '../data/transactions';

const SPECIAL: Partial<Record<TransactionRow['type'], [StringKey, string]>> = {
  transfer: ['transfer', 'swap-horizontal'],
  asset_buy: ['assetBought', 'gold'],
  asset_sell: ['assetSold', 'cash-plus'],
  debt_out: ['debtMoneyOut', 'handshake-outline'],
  debt_in: ['debtMoneyIn', 'handshake-outline'],
};

const INCOMING = new Set<TransactionRow['type']>(['income', 'asset_sell', 'debt_in']);

export const TransactionItem = ({ row, perspective }: { row: TransactionRow; perspective?: number }) => {
  const { t, money, categoryName } = useApp();
  const colors = useColors();
  const special = SPECIAL[row.type];
  const title = special ? t(special[0]) : row.categoryName ? categoryName({ name: row.categoryName, builtIn: row.categoryBuiltIn }) : t('uncategorized');
  const place = row.type === 'transfer' ? `${row.accountName} \u2192 ${row.toAccountName}` : row.jarName ? `${row.accountName} \u00b7 ${row.jarName}` : row.accountName;
  // Inside one account, a transfer is money in or out. Elsewhere it is neither.
  const direction = row.type === 'transfer' ? (perspective === undefined ? 0 : perspective === row.toAccountId ? 1 : -1) : INCOMING.has(row.type) ? 1 : -1;
  const tone: Tone = direction > 0 ? 'success' : 'ink';
  const open = () => {
    if (row.assetId) go(`/asset/${row.assetId}`);
    else if (row.debtId) go(`/debt/${row.debtId}`);
    else go(`/transaction/${row.id}`);
  };
  return (
    <Row
      leading={<Tile round size={46} icon={special?.[1] ?? row.categoryIcon ?? 'help-circle-outline'} color={row.categoryColor ?? colors.muted} />}
      title={title}
      subtitle={row.note ? `${row.note} \u00b7 ${place}` : place}
      value={money(direction === 0 ? row.amountMinor : direction * row.amountMinor, { signed: direction !== 0 })}
      valueTone={tone}
      onPress={open}
    />
  );
};
