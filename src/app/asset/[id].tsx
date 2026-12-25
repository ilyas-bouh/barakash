import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { haptic, useApp, write } from '@/core/app';
import { toISODate } from '@/core/dates/dates';
import { minorToPlain, parseAmount, percentOf } from '@/core/money/money';
import { go, toId } from '@/core/routes';
import { useDb } from '@/core/store';
import { useAccountOptions } from '@/features/accounts/components/useAccountOptions';
import { useAssetDescription } from '@/features/assets/components/assetText';
import { addQuote, listAssets, loadQuotes, sellAsset } from '@/features/assets/data/assets';
import { quoteKey, valueWithQuote } from '@/features/networth/logic/networth';
import { TrendChart } from '@/features/dashboard/components/TrendChart';
import { AmountInput, Button, Card, DateInput, Empty, Icon, IconButton, Line, Money, Screen, Section, Select, Sheet, space, Text } from '@/ui';

export default function AssetDetail() {
  const id = toId(useLocalSearchParams<{ id: string }>().id);
  const { t, today, money, date, currency } = useApp();
  const describe = useAssetDescription();
  const asset = useDb((db) => listAssets(db, today, currency.exponent, true).find((a) => a.id === id), [id, today]);
  const points = useDb((db) => {
    if (!asset) return [];
    const key = quoteKey(asset);
    const byDay = new Map<string, number>();
    for (const q of loadQuotes(db)) {
      if (q.kind === asset.kind && q.assetKey === key && q.date >= asset.purchaseDate) byDay.set(q.date, valueWithQuote(asset, q, currency.exponent));
    }
    return [...byDay].map(([day, value]) => ({ date: day, value })).slice(-60);
  }, [asset, currency.exponent]);
  const { options: accounts } = useAccountOptions();
  const [sheet, setSheet] = useState<'sell' | 'value' | null>(null);
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState(today);
  const [accountId, setAccountId] = useState(0);
  const [error, setError] = useState<string | null>(null);
  if (!asset) return <Screen title=""><Empty icon="gold" title={t('notFound')} body={t('notFoundBody')} /></Screen>;

  const open = (which: 'sell' | 'value') => {
    setAmount(asset.source === 'unknown' ? '' : minorToPlain(asset.minor, currency.exponent));
    setError(null);
    setSheet(which);
  };
  const submit = () => {
    const minor = parseAmount(amount, currency.exponent);
    if (minor === null || (sheet === 'value' && minor === 0)) return setError(t('invalidAmount'));
    if (sheet === 'sell' && day < asset.purchaseDate) return setError(t('soldBeforeBought'));
    const ok = sheet === 'sell'
      ? write((db) => sellAsset(db, asset, minor, day, accountId || null)).ok
      : write((db) => addQuote(db, { kind: 'other', assetKey: quoteKey(asset), price: minorToPlain(minor, currency.exponent), karat: null, source: 'manual', quotedAt: Date.now() })).ok;
    if (ok) { haptic('success'); setSheet(null); }
  };
  const sold = asset.disposedDate !== null;
  const gain = asset.gain;
  return (
    <Screen title={asset.name} right={sold ? undefined : () => <IconButton icon="pencil-outline" label={t('edit')} onPress={() => go('/asset/edit', { id })} />}>
      <Card>
        <Text variant="label" tone="muted">{t(sold ? 'soldFor' : 'currentValue')}</Text>
        {asset.source === 'unknown' ? <Text variant="title" tone="muted">{t('noPrice')}</Text> : <Money minor={asset.minor} variant="hero" />}
        {gain !== null && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name={gain >= 0 ? 'trending-up' : 'trending-down'} tone={gain >= 0 ? 'success' : 'danger'} />
            <Text variant="strong" tone={gain >= 0 ? 'success' : 'danger'}>
              {`${t(gain >= 0 ? 'gain' : 'loss')} ${money(Math.abs(gain))}${asset.purchaseMinor ? ` (${percentOf(Math.abs(gain), asset.purchaseMinor)}%)` : ''}`}
            </Text>
          </View>
        )}
        {!sold && <Text variant="caption" tone="muted">{asset.quotedAt ? t('lastUpdated', { date: date(toISODate(new Date(asset.quotedAt))) }) : t(asset.source === 'purchase' ? 'usingPurchasePrice' : 'addPriceToValue')}</Text>}
      </Card>
      {!sold && (
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {asset.kind === 'other' ? <Button grow kind="soft" label={t('updateValue')} onPress={() => open('value')} /> : <Button grow kind="soft" label={t('updatePrice')} onPress={() => go('/prices')} />}
          <Button grow kind="soft" label={t('sell')} onPress={() => open('sell')} />
        </View>
      )}
      <Section title={t('details')}>
        <Card>
          <Line label={t('type')} value={describe(asset)} />
          {asset.purchaseMinor !== null && <Line label={t('pricePaid')} value={money(asset.purchaseMinor)} />}
          <Line label={t('purchaseDate')} value={date(asset.purchaseDate)} />
          {asset.disposedDate && <Line label={t('saleDate')} value={date(asset.disposedDate)} />}
          <Line label={t('countForZakat')} value={t(asset.zakatable ? 'yes' : 'no')} />
          {asset.note ? <Text tone="muted">{asset.note}</Text> : null}
        </Card>
      </Section>
      {points.length > 1 && <Section title={t('valueHistory')}><Card><TrendChart points={points} /></Card></Section>}
      <Sheet form visible={sheet !== null} title={t(sheet === 'value' ? 'updateValue' : 'sell')} onClose={() => setSheet(null)}>
        <View style={{ padding: space.lg, gap: space.lg }}>
          <AmountInput label={t(sheet === 'value' ? 'currentValue' : 'saleAmount')} value={amount} onChangeText={(v) => { setAmount(v); setError(null); }} error={error} />
          {sheet === 'sell' && (
            <>
              <DateInput label={t('saleDate')} value={day} onChange={(d) => d && setDay(d)} max={today} />
              <Select label={t('receivedIn')} value={accountId} options={[{ value: 0, label: t('noAccount') }, ...accounts]} onChange={setAccountId} />
            </>
          )}
          <Button label={t(sheet === 'value' ? 'save' : 'sell')} onPress={submit} />
        </View>
      </Sheet>
    </Screen>
  );
}
