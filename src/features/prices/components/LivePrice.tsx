import { useCallback, useEffect, useState } from 'react';
import { useApp, write } from '@/core/app';
import { toISODate } from '@/core/dates/dates';
import { mul, parseDecimal, toDecimalString, type Frac } from '@/core/money/fraction';
import { fracToMinor } from '@/core/money/money';
import { useDb } from '@/core/store';
import { latestQuote } from '@/features/assets/data/assets';
import { shownPrice } from '@/features/assets/logic/metals';
import { Button, Card, Line, Text } from '@/ui';
import { fetchPrices, storePrices } from '../data/refresh';
import { needsFetch } from '../logic/fresh';

interface Props {
  kind: 'gold' | 'silver' | 'crypto';
  /** 'gold', 'silver' or a coin id. */
  assetKey: string;
  label: string;
  /** How many grams or coins are being added, to show what they are worth. */
  amount: Frac | null;
}

/** Today's price inside a form. Goes online only when the saved price is old. */
export const LivePrice = ({ kind, assetKey, label, amount }: Props) => {
  const { t, money, date, currency } = useApp();
  const quote = useDb((db) => latestQuote(db, kind, assetKey), [kind, assetKey]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const fetchNow = useCallback(async () => {
    setBusy(true);
    setFailed(false);
    const coin = kind === 'crypto' ? assetKey : null;
    const prices = await fetchPrices(currency.code, coin ? [coin] : []);
    const got = coin ? prices.coins.has(coin) : prices[kind as 'gold' | 'silver'] !== null;
    if (got) write((db) => storePrices(db, prices, Date.now()));
    setFailed(!got);
    setBusy(false);
  }, [kind, assetKey, currency.code]);

  // Judged once, as the price appears. Its parent gives it a new key for another price.
  const [stale] = useState(() => needsFetch(quote, Date.now()));
  useEffect(() => {
    if (!stale) return;
    const timer = setTimeout(fetchNow, 0);
    return () => clearTimeout(timer);
  }, [stale, fetchNow]);

  const value = quote ? shownPrice(kind, quote) : null;
  const show = (f: Frac) => {
    const minor = fracToMinor(f, currency.exponent);
    // Coins worth less than one unit of money keep their extra decimals.
    return minor < 100 ? `${toDecimalString(f, 10)} ${currency.code}` : money(minor);
  };

  return (
    <Card>
      <Line strong label={label} value={value ? show(value) : t(busy ? 'refreshing' : 'noPrice')} />
      {value && amount && <Line label={t('currentValue')} value={show(mul(value, amount))} />}
      {quote && <Text variant="caption" tone="muted">{`${t('priceFrom', { date: date(toISODate(new Date(quote.quotedAt))) })} \u00b7 ${t(quote.source === 'online' ? 'sourceOnline' : 'sourceManual')}`}</Text>}
      {kind !== 'crypto' && <Text variant="caption" tone="muted">{t('shopPriceNote')}</Text>}
      {failed && <Text variant="caption" tone="danger">{t('pricesFailed')}</Text>}
      <Button kind="plain" icon="refresh" label={t(busy ? 'refreshing' : 'refreshPrices')} busy={busy} onPress={fetchNow} />
    </Card>
  );
};

export const parsedAmount = (text: string | null) => (text && !/^0(\.0*)?$/.test(text) && text.length <= 40 ? parseDecimal(text) : null);
