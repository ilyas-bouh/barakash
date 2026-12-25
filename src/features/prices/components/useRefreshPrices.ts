import { useState } from 'react';
import { haptic, useApp, write } from '@/core/app';
import { showToast, useDb } from '@/core/store';
import { listAssets } from '@/features/assets/data/assets';
import { fetchPrices, storePrices } from '../data/refresh';
import { COINS } from '../logic/coins';

export const useRefreshPrices = () => {
  const { t, today, currency } = useApp();
  const [busy, setBusy] = useState(false);
  const coins = useDb((db) => {
    const held = listAssets(db, today, currency.exponent).filter((a) => a.kind === 'crypto' && a.coinId);
    return [...new Map<string, string>([...COINS.map(([id, symbol]) => [id, symbol] as const), ...held.map((a) => [a.coinId!, a.symbol || a.name] as const)])];
  }, [today, currency.exponent]);
  const refresh = async () => {
    setBusy(true);
    try {
      const prices = await fetchPrices(currency.code, coins.map(([id]) => id));
      const updated = 2 + coins.length - prices.failed.length;
      if (updated === 0) {
        haptic('warning');
        showToast(t('pricesFailed'), { tone: 'attention' });
        return;
      }
      if (!write((db) => storePrices(db, prices, Date.now())).ok) return;
      haptic('success');
      const names = new Map([...coins, ['gold', t('gold')], ['silver', t('silver')]] as [string, string][]);
      if (prices.failed.length) showToast(t('pricesPartial', { names: prices.failed.map((f) => names.get(f) ?? f).join(', ') }), { tone: 'attention' });
      else showToast(t('pricesUpdated'));
    } finally {
      setBusy(false);
    }
  };
  return { busy, refresh, coins };
};
