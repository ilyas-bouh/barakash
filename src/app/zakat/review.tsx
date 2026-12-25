import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { haptic, useApp, write } from '@/core/app';
import { toISODate } from '@/core/dates/dates';
import { db } from '@/core/db/client';
import { frac, mul, normalizeDecimalInput, parseDecimal } from '@/core/money/fraction';
import { fracToMinor, minorToPlain, parseAmount } from '@/core/money/money';
import type { StringKey } from '@/core/i18n/translate';
import { finenessPercent, grams } from '@/features/assets/components/assetText';
import { addQuote } from '@/features/assets/data/assets';
import { KARATS, price24k, SILVER_FINENESS } from '@/features/assets/logic/metals';
import { useRefreshPrices } from '@/features/prices/components/useRefreshPrices';
import { ZakatOptions } from '@/features/zakat/components/ZakatOptions';
import { prefillZakat, saveCalculation } from '@/features/zakat/data/zakat';
import { calculateZakat, isPriceStale, missingPrices, type ZakatInput } from '@/features/zakat/logic/zakat';
import { AmountInput, Button, Card, Chip, IconButton, Input, Notice, Screen, Section, space, Text, Toggle, Tile } from '@/ui';

const MONEY: [keyof Pick<ZakatInput, 'cash' | 'savings' | 'jars' | 'crypto' | 'other' | 'receivables' | 'debts'>, StringKey, StringKey | null][] = [
  ['cash', 'zakatCash', 'zakatCashHint'], ['savings', 'savings', 'zakatSavingsHint'], ['jars', 'jars', null], ['crypto', 'crypto', null],
  ['other', 'otherAssets', 'zakatOtherHint'], ['receivables', 'zakatReceivables', 'zakatReceivablesHint'], ['debts', 'zakatDebtsDue', 'zakatDebtsHint'],
];
interface Metal { id: string; name: string; weight: string; purity: number; jewelry: boolean }

export default function ZakatReview() {
  const { t, today, currency, money, date, settings } = useApp();
  // Read once: from here the user edits a copy, and their data stays unchanged.
  const [prefill] = useState(() => prefillZakat(db, today, currency.exponent));
  const { busy, refresh } = useRefreshPrices();
  const { input } = prefill;
  const [now] = useState(() => Date.now());
  const [goldText, setGoldText] = useState(input.goldPrice?.price ?? '');
  const [karat, setKarat] = useState(input.goldPrice?.karat ?? 24);
  const [silverText, setSilverText] = useState(input.silverPrice ?? '');
  const [quotes, setQuotes] = useState({ gold: prefill.goldQuotedAt, silver: prefill.silverQuotedAt });
  const [amounts, setAmounts] = useState(() => Object.fromEntries(MONEY.map(([k]) => [k, input[k] ? minorToPlain(input[k], currency.exponent) : ''])) as Record<(typeof MONEY)[number][0], string>);
  const [gold, setGold] = useState<Metal[]>(() => input.gold.map((g) => ({ id: g.id, name: g.name, weight: grams(g.weightMg), purity: g.karat, jewelry: g.jewelry })));
  const [silver, setSilver] = useState<Metal[]>(() => input.silver.map((s) => ({ id: s.id, name: s.name, weight: grams(s.weightMg), purity: s.fineness, jewelry: s.jewelry })));
  const [tried, setTried] = useState(false);

  const price = (text: string) => { const p = normalizeDecimalInput(text); return p && !/^0(\.0*)?$/.test(p) && p.length <= 30 ? p : null; };
  const toMg = (text: string): number | null => {
    const n = normalizeDecimalInput(text);
    if (!n || n.length > 12) return null;
    const mg = mul(parseDecimal(n), frac(1000));
    return mg.n % mg.d === 0n ? Number(mg.n / mg.d) : null;
  };
  const amountOf = (text: string) => (text.trim() === '' ? 0 : parseAmount(text, currency.exponent));
  const goldPrice = price(goldText);
  const silverPrice = price(silverText);
  const invalid = Object.values(amounts).some((v) => amountOf(v) === null) || [...gold, ...silver].some((m) => toMg(m.weight) === null)
    || (goldText.trim() !== '' && !goldPrice) || (silverText.trim() !== '' && !silverPrice);

  const build = (): ZakatInput => ({
    exponent: currency.exponent,
    ...(Object.fromEntries(MONEY.map(([k]) => [k, amountOf(amounts[k]) ?? 0])) as Record<(typeof MONEY)[number][0], number>),
    goldPrice: goldPrice ? { price: goldPrice, karat } : null, silverPrice,
    gold: gold.map((g) => ({ id: g.id, name: g.name, weightMg: toMg(g.weight) ?? 0, karat: g.purity, jewelry: g.jewelry })),
    silver: silver.map((s) => ({ id: s.id, name: s.name, weightMg: toMg(s.weight) ?? 0, fineness: s.purity, jewelry: s.jewelry })),
    nisabBasis: settings.zakatNisab, yearType: settings.zakatYear, includeJewelry: settings.zakatJewelry, deductDebts: settings.zakatDebts, includeJars: settings.zakatJars,
  });
  const missing = missingPrices(build());

  const calculate = () => {
    setTried(true);
    if (invalid || missing.length) return haptic('warning');
    const ready = build();
    const time = Date.now();
    const goldChanged = goldPrice !== null && (goldPrice !== input.goldPrice?.price || karat !== input.goldPrice?.karat) && quotes.gold === prefill.goldQuotedAt;
    const silverChanged = silverPrice !== null && silverPrice !== input.silverPrice && quotes.silver === prefill.silverQuotedAt;
    const saved = write((d) => d.transaction((tx) => {
      if (goldChanged) addQuote(tx, { kind: 'gold', assetKey: 'gold', price: goldPrice, karat, source: 'manual', quotedAt: time });
      if (silverChanged) addQuote(tx, { kind: 'silver', assetKey: 'silver', price: silverPrice, karat: null, source: 'manual', quotedAt: time });
      return saveCalculation(tx, {
        input: ready, result: calculateZakat(ready), currency: currency.code,
        goldQuotedAt: goldChanged ? time : quotes.gold, silverQuotedAt: silverChanged ? time : quotes.silver,
      }, today);
    }));
    if (saved.ok) { haptic('success'); router.replace(`/zakat/${saved.value}` as Href); }
  };

  const onRefresh = async () => {
    await refresh();
    const fresh = prefillZakat(db, today, currency.exponent);
    if (fresh.goldQuotedAt !== quotes.gold && fresh.input.goldPrice) { setGoldText(fresh.input.goldPrice.price); setKarat(fresh.input.goldPrice.karat); }
    if (fresh.silverQuotedAt !== quotes.silver && fresh.input.silverPrice) setSilverText(fresh.input.silverPrice);
    if (fresh.cryptoQuotedAt !== prefill.cryptoQuotedAt && fresh.input.crypto) setAmounts((a) => ({ ...a, crypto: minorToPlain(fresh.input.crypto, currency.exponent) }));
    setQuotes({ gold: fresh.goldQuotedAt, silver: fresh.silverQuotedAt });
  };
  const oldest = [settings.zakatNisab === 'gold' || gold.length ? quotes.gold : null, settings.zakatNisab === 'silver' || silver.length ? quotes.silver : null, input.crypto ? prefill.cryptoQuotedAt : null]
    .filter((q): q is number => q !== null).sort((a, b) => a - b)[0];

  const metalEditor = (kind: 'gold' | 'silver', items: Metal[], update: (items: Metal[]) => void) => (
    <Section title={t(kind)} action={{ label: t('add'), onPress: () => update([...items, { id: `new${Date.now()}`, name: t(kind), weight: '', purity: kind === 'gold' ? 24 : 9990, jewelry: false }]) }}>
      {items.length === 0 && <Text tone="muted">{t(kind === 'gold' ? 'noGoldAdded' : 'noSilverAdded')}</Text>}
      {items.map((m) => {
        const change = (patch: Partial<Metal>) => update(items.map((x) => (x.id === m.id ? { ...x, ...patch } : x)));
        return (
          <Card key={m.id}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Tile size={40} icon={kind === 'gold' ? 'gold' : 'circle-multiple-outline'} color={kind === 'gold' ? '#B7860B' : '#6B7C79'} />
              <Text variant="strong" style={{ flex: 1 }}>{m.name}</Text>
              <IconButton icon="close" tone="muted" label={t('remove')} onPress={() => update(items.filter((x) => x.id !== m.id))} />
            </View>
            <Input label={t('weight')} value={m.weight} onChangeText={(weight) => change({ weight })} keyboardType="decimal-pad" suffix={t('gramsShort')} error={tried && toMg(m.weight) === null ? t('invalidWeight') : null} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {(kind === 'gold' ? KARATS : SILVER_FINENESS).map((p) => <Chip key={p} label={kind === 'gold' ? t('karatN', { n: p }) : finenessPercent(p)} selected={m.purity === p} onPress={() => change({ purity: p })} />)}
            </View>
            <View style={{ marginHorizontal: -space.lg, marginBottom: -space.md }}><Toggle label={t('personalJewelry')} value={m.jewelry} onChange={(jewelry) => change({ jewelry })} /></View>
          </Card>
        );
      })}
    </Section>
  );

  return (
    <Screen
      title={t('zakatReview')}
      footer={
        <>
          {tried && (invalid || missing.length > 0) && <Text variant="label" tone="danger" center>{t(invalid ? 'fixErrors' : missing[0] === 'goldPrice' ? 'needGoldPrice' : 'needSilverPrice')}</Text>}
          <Button label={t('showResult')} onPress={calculate} />
        </>
      }
    >
      <Text tone="muted">{t('zakatReviewHelp')}</Text>
      <Section title={t('prices')}>
        {oldest !== undefined && isPriceStale(oldest, now) && <Notice>{t('priceStale', { date: date(toISODate(new Date(oldest))) })}</Notice>}
        <Button kind="soft" icon="refresh" label={t(busy ? 'refreshing' : 'refreshPrices')} busy={busy} onPress={onRefresh} />
        <Input
          label={t('goldPriceFor', { n: karat })} value={goldText} onChangeText={setGoldText} keyboardType="decimal-pad" suffix={currency.code}
          error={tried && (missing.includes('goldPrice') || (goldText !== '' && !goldPrice)) ? t('invalidPrice') : null}
          hint={goldPrice && karat !== 24 ? t('equals24k', { amount: money(fracToMinor(price24k(parseDecimal(goldPrice), karat), currency.exponent)) }) : undefined}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {KARATS.map((k) => <Chip key={k} label={t('karatN', { n: k })} selected={karat === k} onPress={() => setKarat(k)} />)}
        </View>
        <Input label={t('silverPerGram')} value={silverText} onChangeText={setSilverText} keyboardType="decimal-pad" suffix={currency.code} error={tried && (missing.includes('silverPrice') || (silverText !== '' && !silverPrice)) ? t('invalidPrice') : null} />
      </Section>
      <Section title={t('whatYouHave')}>
        <View style={{ gap: space.lg }}>
          {MONEY.map(([key, label, hint]) => (
            <AmountInput key={key} label={t(label)} value={amounts[key]} onChangeText={(v) => setAmounts((a) => ({ ...a, [key]: v }))} placeholder="0" hint={hint ? t(hint) : undefined} error={amountOf(amounts[key]) === null ? t('invalidAmount') : null} />
          ))}
        </View>
      </Section>
      {metalEditor('gold', gold, setGold)}
      {metalEditor('silver', silver, setSilver)}
      <Section title={t('zakatOptions')}><ZakatOptions /></Section>
    </Screen>
  );
}
