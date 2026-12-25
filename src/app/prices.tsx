import { useState } from 'react';
import { View } from 'react-native';
import { confirm, haptic, useApp, write } from '@/core/app';
import { toISODate } from '@/core/dates/dates';
import type { PriceQuote } from '@/core/db/schema';
import { normalizeDecimalInput, toDecimalString } from '@/core/money/fraction';
import { fracToMinor } from '@/core/money/money';
import { useDb } from '@/core/store';
import { addQuote, deleteQuote, quoteHistory } from '@/features/assets/data/assets';
import { GOLD_KARAT, pureSilverPrice, shownPrice } from '@/features/assets/logic/metals';
import { useRefreshPrices } from '@/features/prices/components/useRefreshPrices';
import { isPriceStale } from '@/features/zakat/logic/zakat';
import { Button, Card, Chip, Empty, IconButton, Input, Line, List, Notice, Row, Screen, Section, Segmented, space, Text } from '@/ui';

type Metal = 'gold' | 'silver' | 'crypto';

export default function Prices() {
  const { t, money, date, currency } = useApp();
  const { busy, refresh, coins } = useRefreshPrices();
  const [tab, setTab] = useState<Metal>('gold');
  const [coin, setCoin] = useState(coins[0]?.[0] ?? '');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  const key = tab === 'crypto' ? coin : tab;
  const history = useDb((db) => (key ? quoteHistory(db, tab, key) : []), [tab, key]);
  const latest = history[0];

  const perUnit = (q: PriceQuote) => {
    const value = shownPrice(tab, q);
    const minor = fracToMinor(value, currency.exponent);
    // Coins worth less than one unit of money keep their extra decimals.
    return minor < 100 ? `${toDecimalString(value, 10)} ${currency.code}` : money(minor);
  };
  const save = () => {
    const price = normalizeDecimalInput(text);
    if (!price || /^0(\.0*)?$/.test(price) || price.length > 30) return setError(t('invalidPrice'));
    const stored = tab === 'silver' ? toDecimalString(pureSilverPrice(price), 6) : price;
    const quote = { kind: tab, assetKey: key, price: stored, karat: tab === 'gold' ? GOLD_KARAT : null, source: 'manual' as const, quotedAt: Date.now() };
    if (write((db) => addQuote(db, quote)).ok) { haptic('success'); setText(''); }
  };
  const change = (next: Metal) => { setTab(next); setText(''); setError(null); };
  const usable = tab !== 'crypto' || coin !== '';

  return (
    <Screen title={t('prices')}>
      <Card>
        <Button icon="refresh" label={t(busy ? 'refreshing' : 'refreshPrices')} busy={busy} onPress={refresh} />
        <Text variant="caption" tone="muted">{t('refreshNote')}</Text>
      </Card>
      <Segmented value={tab} onChange={change} options={[{ value: 'gold', label: t('gold') }, { value: 'silver', label: t('silver') }, { value: 'crypto', label: t('crypto') }]} />
      {tab === 'crypto' && (coins.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {coins.map(([id, label]) => <Chip key={id} label={label} selected={id === coin} onPress={() => { setCoin(id); setText(''); }} />)}
        </View>
      ) : <Empty icon="bitcoin" title={t('noCrypto')} body={t('noCryptoBody')} />)}
      {usable && (
        <>
          {latest && isPriceStale(latest.quotedAt, now) && <Notice>{t('priceStale', { date: date(toISODate(new Date(latest.quotedAt))) })}</Notice>}
          {latest && tab !== 'crypto' && (
            <Card>
              <Line strong label={t(tab === 'gold' ? 'gold18PerGram' : 'silver925PerGram')} value={perUnit(latest)} />
              <Text variant="caption" tone="muted">{t('shopPriceNote')}</Text>
            </Card>
          )}
          <Section title={t('enterPrice')}>
            <Input label={t(tab === 'crypto' ? 'pricePerCoin' : tab === 'gold' ? 'gold18PerGram' : 'silver925PerGram')} value={text} onChangeText={(v) => { setText(v); setError(null); }} keyboardType="decimal-pad" suffix={currency.code} error={error} placeholder="0" />
            <Button kind="soft" label={t('savePrice')} onPress={save} />
          </Section>
          <Section title={t('priceHistory')}>
            {history.length ? (
              <List>
                {history.map((q) => (
                  <Row
                    key={q.id}
                    title={perUnit(q)}
                    subtitle={`${date(toISODate(new Date(q.quotedAt)))} \u00b7 ${t(q.source === 'online' ? 'sourceOnline' : 'sourceManual')}`}
                    trailing={<IconButton icon="trash-can-outline" tone="muted" label={t('delete')} onPress={() => confirm(t, 'deletePrice', 'deletePriceBody', 'delete', () => { write((db) => deleteQuote(db, q.id)); })} />}
                  />
                ))}
              </List>
            ) : <Empty icon="tag-outline" title={t('noPrices')} body={t('noPricesBody')} />}
          </Section>
        </>
      )}
    </Screen>
  );
}
