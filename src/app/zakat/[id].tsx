import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { confirm, haptic, useApp, write } from '@/core/app';
import { toISODate } from '@/core/dates/dates';
import type { StringKey } from '@/core/i18n/translate';
import { parseDecimal } from '@/core/money/fraction';
import { currencyByCode, formatMoney, fracToMinor, minorToPlain, parseAmount } from '@/core/money/money';
import { returnTo, toId } from '@/core/routes';
import { useDb } from '@/core/store';
import { useAccountOptions } from '@/features/accounts/components/useAccountOptions';
import { finenessPercent, grams } from '@/features/assets/components/assetText';
import { price24k } from '@/features/assets/logic/metals';
import { listCategories } from '@/features/transactions/data/categories';
import { addZakatPayment, deleteCalculation, deleteZakatPayment, listCalculations, listZakatPayments, type ZakatSnapshot } from '@/features/zakat/data/zakat';
import { isPriceStale, ZAKAT_RATE_LABEL, type ZakatLine, type ZakatLineKey } from '@/features/zakat/logic/zakat';
import { AmountInput, Button, Card, DateInput, Divider, Empty, Icon, IconButton, Line, List, Notice, Row, Screen, Section, Select, Sheet, space, Text } from '@/ui';

const LABEL: Record<ZakatLineKey, StringKey> = {
  cash: 'zakatCash', savings: 'savings', jars: 'jars', gold: 'gold', silver: 'silver', crypto: 'crypto', other: 'otherAssets', receivables: 'zakatReceivables', debts: 'zakatDebtsDue',
};
const REASON: Record<NonNullable<ZakatLine['reason']>, StringKey> = { jewelry: 'excludedJewelry', jars: 'excludedJars', debts: 'excludedDebts' };

export default function ZakatResultScreen() {
  const id = toId(useLocalSearchParams<{ id: string }>().id);
  const { t, today, date, hijri, language } = useApp();
  const row = useDb((db) => listCalculations(db).find((c) => c.id === id), [id]);
  const payments = useDb((db) => (id ? listZakatPayments(db, id) : []), [id]);
  const giving = useDb((db) => listCategories(db).find((c) => c.builtIn === 'catGiving')?.id ?? null);
  const { options: accounts, defaultId } = useAccountOptions();
  const [paying, setPaying] = useState(false);
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState(today);
  const [chosen, setAccount] = useState<number | undefined>();
  const accountId = chosen ?? defaultId ?? 0;
  const [error, setError] = useState<string | null>(null);
  if (!row) return <Screen title=""><Empty icon="calculator-variant-outline" title={t('notFound')} body={t('notFoundBody')} /></Screen>;

  const snapshot = JSON.parse(row.snapshot) as ZakatSnapshot;
  const { input, result } = snapshot;
  const currency = currencyByCode(snapshot.currency);
  // Always the currency used at the time, even if settings changed since.
  const money = (minor: number) => formatMoney(minor, currency, language);
  const left = Math.max(row.dueMinor - row.paid, 0);
  const describe = (l: ZakatLine) => [
    l.weightMg !== undefined ? t('gramsN', { n: grams(l.weightMg) }) : null, l.karat ? t('karatN', { n: l.karat }) : null,
    l.fineness ? finenessPercent(l.fineness) : null, l.reason ? t(REASON[l.reason]) : null,
  ].filter(Boolean).join(' \u00b7 ');
  const quoted = (at: number | null) => (at ? t('priceFrom', { date: date(toISODate(new Date(at))) }) : undefined);
  const stale = [snapshot.goldQuotedAt, snapshot.silverQuotedAt].some((q) => q !== null && isPriceStale(q, row.createdAt));

  const pay = () => {
    const amountMinor = parseAmount(amount, currency.exponent);
    if (!amountMinor) return setError(t('invalidAmount'));
    const result_ = write((db) => addZakatPayment(db, { calculationId: row.id, amountMinor, date: day, note: t('zakat'), accountId: accountId || null, categoryId: giving }));
    if (result_.ok) { haptic('success'); setPaying(false); }
  };
  const remove = () => confirm(t, 'deleteCalculation', 'deleteCalculationBody', 'delete', () => {
    if (write((db) => deleteCalculation(db, row.id)).ok) returnTo('/zakat');
  });
  return (
    <Screen title={t('zakatResult')} right={() => <IconButton icon="trash-can-outline" label={t('delete')} onPress={remove} />}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name={row.isEstimate ? 'clock-outline' : 'check-decagram-outline'} tone={row.isEstimate ? 'attention' : 'success'} size={20} />
          <Text variant="label" tone={row.isEstimate ? 'attention' : 'success'}>{t(row.isEstimate ? 'estimate' : 'final')}</Text>
        </View>
        <Text variant="label" tone="muted">{t('zakatDue')}</Text>
        <Text variant="hero" adjustsFontSizeToFit numberOfLines={1}>{money(result.due)}</Text>
        <Text tone="muted">{t(result.reachesNisab ? 'reachesNisab' : 'underNisab')}</Text>
        <Text variant="caption" tone="muted">{`${date(row.calculatedOn)} \u00b7 ${hijri(row.calculatedOn)}`}</Text>
      </Card>
      {row.isEstimate && <Notice>{t('estimateNote')}</Notice>}
      {stale && <Notice>{t('calculatedWithOldPrices')}</Notice>}

      <Section title={t('breakdown')}>
        <Card>
          {/* Subtracted debts have their own line under the total. */}
          {result.lines.filter((l) => l.key !== 'debts' || !l.included).map((l, i) => (
            <Line key={i} label={l.label ? `${t(LABEL[l.key])}: ${l.label}` : t(LABEL[l.key])} value={l.included ? money(l.amount) : t('notCounted')} note={[describe(l), l.included ? null : money(l.amount)].filter(Boolean).join(' \u00b7 ') || undefined} tone={l.included ? 'ink' : 'muted'} />
          ))}
          <Divider />
          <Line label={t('totalAssets')} value={money(result.assets)} />
          {result.debts > 0 && <Line label={t('deductedDebts')} value={money(-result.debts)} />}
          <Line strong label={t('netWealth')} value={money(result.net)} />
          <Line label={t('nisab')} note={t(input.nisabBasis === 'gold' ? 'nisabGoldFormula' : 'nisabSilverFormula')} value={money(result.nisab)} />
          <Divider />
          <Line strong label={t('zakatDue')} note={result.reachesNisab ? t('rateFormula', { rate: ZAKAT_RATE_LABEL[input.yearType] }) : t('nothingDueFormula')} value={money(result.due)} tone="primary" />
        </Card>
      </Section>

      <Section title={t('pricesUsed')}>
        <Card>
          {input.goldPrice && <Line label={t('goldPriceFor', { n: input.goldPrice.karat })} value={money(fracToMinor(parseDecimal(input.goldPrice.price), currency.exponent))} note={quoted(snapshot.goldQuotedAt)} />}
          {input.goldPrice && input.goldPrice.karat !== 24 && <Line label={t('goldPriceFor', { n: 24 })} value={money(fracToMinor(price24k(parseDecimal(input.goldPrice.price), input.goldPrice.karat), currency.exponent))} />}
          {input.silverPrice && <Line label={t('silverPerGram')} value={money(fracToMinor(parseDecimal(input.silverPrice), currency.exponent))} note={quoted(snapshot.silverQuotedAt)} />}
        </Card>
      </Section>

      {result.due > 0 && (
        <Section title={t('payments')}>
          <Card>
            <Line label={t('paid')} value={money(row.paid)} />
            <Line strong label={t('stillToPay')} value={money(left)} tone={left === 0 ? 'success' : 'ink'} />
            <Button kind="soft" label={t('recordPayment')} onPress={() => { setAmount(minorToPlain(left, currency.exponent)); setError(null); setPaying(true); }} />
          </Card>
          {payments.length > 0 && (
            <List>
              {payments.map((p) => (
                <Row key={p.id} icon="hand-heart-outline" title={money(p.amountMinor)} subtitle={date(p.date)} trailing={<IconButton icon="trash-can-outline" tone="muted" label={t('delete')} onPress={() => confirm(t, 'deletePayment', 'deleteZakatPaymentBody', 'delete', () => { write((db) => deleteZakatPayment(db, p.id)); })} />} />
              ))}
            </List>
          )}
        </Section>
      )}
      <Notice tone="primary">{t('zakatDisclaimer')}</Notice>
      <Sheet form visible={paying} title={t('recordPayment')} onClose={() => setPaying(false)}>
        <View style={{ padding: space.lg, gap: space.lg }}>
          <AmountInput label={t('amount')} value={amount} onChangeText={(v) => { setAmount(v); setError(null); }} error={error} />
          <DateInput label={t('date')} value={day} onChange={(d) => d && setDay(d)} max={today} />
          <Select label={t('paidFrom')} value={accountId} options={[{ value: 0, label: t('noAccount'), note: t('zakatNoAccountNote') }, ...accounts]} onChange={setAccount} />
          <Button label={t('save')} onPress={pay} />
        </View>
      </Sheet>
    </Screen>
  );
}
