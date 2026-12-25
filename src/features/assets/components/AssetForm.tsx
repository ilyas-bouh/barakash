import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { confirm, haptic, useApp, write } from '@/core/app';
import type { Asset } from '@/core/db/schema';
import { frac, mul, normalizeDecimalInput, parseDecimal } from '@/core/money/fraction';
import { minorToPlain, parseAmount } from '@/core/money/money';
import { back, returnTo } from '@/core/routes';
import { useDb } from '@/core/store';
import { useAccountOptions } from '@/features/accounts/components/useAccountOptions';
import { finenessPercent, grams, OTHER_TYPES } from '@/features/assets/components/assetText';
import { addQuote, assetPurchase, deleteAsset, listAssets, saveAsset } from '@/features/assets/data/assets';
import { GOLD_KARAT, SILVER_925 } from '@/features/assets/logic/metals';
import { LivePrice, parsedAmount } from '@/features/prices/components/LivePrice';
import { COINS } from '@/features/prices/logic/coins';
import { AmountInput, Card, Chip, DateInput, Input, SaveBar, Screen, Segmented, Select, space, Text, Toggle } from '@/ui';

/** The add and edit form for gold, silver, crypto and other assets. `header` sits above the fields. */
export const AssetForm = ({ id, start, header }: { id?: number; start?: Asset['kind']; header?: ReactNode }) => {
  const { t, today, currency } = useApp();
  const row = useDb((db) => listAssets(db, today, currency.exponent, true).find((a) => a.id === id), [id, today]);
  const purchase = useDb((db) => (id ? assetPurchase(db, id) : undefined), [id]);
  const kind: Asset['kind'] = row?.kind ?? (start && ['gold', 'silver', 'crypto', 'other'].includes(start) ? start : 'gold');
  const { options: accounts } = useAccountOptions(purchase?.accountId);

  const [name, setName] = useState(row?.name ?? '');
  const [weight, setWeight] = useState(row?.weightMg ? grams(row.weightMg) : '');
  const [karat, setKarat] = useState(row?.karat ?? GOLD_KARAT);
  const [fineness, setFineness] = useState(row?.fineness ?? SILVER_925);
  const [purpose, setPurpose] = useState<Asset['purpose']>(row?.purpose ?? 'investment');
  const [coin, setCoin] = useState<string>(row?.coinId ?? 'bitcoin');
  // A coin or purity saved by an earlier version stays selectable on its own asset.
  const coinOptions = COINS.map(([c, s, n]) => ({ value: c as string, label: n as string, note: s as string }));
  if (row?.coinId && !coinOptions.some((o) => o.value === row.coinId)) coinOptions.push({ value: row.coinId, label: row.symbol ?? row.coinId, note: row.coinId });
  const karats = [...new Set([GOLD_KARAT, row?.karat ?? GOLD_KARAT])];
  const finenesses = [...new Set([SILVER_925, row?.fineness ?? SILVER_925])];
  const [quantity, setQuantity] = useState(row?.quantity ?? '');
  const [otherType, setOtherType] = useState<NonNullable<Asset['otherType']>>(row?.otherType ?? 'property');
  const [value, setValue] = useState(row?.kind === 'other' && row.source === 'quote' ? minorToPlain(row.minor, currency.exponent) : '');
  const [zakatable, setZakatable] = useState(row?.zakatable ?? kind !== 'other');
  const [price, setPrice] = useState(row?.purchaseMinor != null ? minorToPlain(row.purchaseMinor, currency.exponent) : '');
  const [purchaseDate, setPurchaseDate] = useState(row?.purchaseDate ?? today);
  const [accountId, setAccountId] = useState<number>(purchase?.accountId ?? 0);
  const [note, setNote] = useState(row?.note ?? '');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  const metal = kind === 'gold' || kind === 'silver';
  const save = () => {
    const weightText = normalizeDecimalInput(weight);
    const scaled = weightText ? mul(parseDecimal(weightText), frac(1000)) : null;
    const weightMg = scaled && scaled.n % scaled.d === 0n ? Number(scaled.n / scaled.d) : null;
    const amount = normalizeDecimalInput(quantity);
    const paid = price.trim() === '' ? null : parseAmount(price, currency.exponent);
    const worth = parseAmount(value, currency.exponent);
    const coinId = coin;
    const found = {
      name: kind === 'other' && !name.trim() ? t('required') : undefined,
      weight: metal && (!weightMg || weightMg <= 0 || weightMg > 1_000_000_000) ? t('invalidWeight') : undefined,
      quantity: kind === 'crypto' && (!amount || /^0(\.0*)?$/.test(amount) || amount.length > 40) ? t('invalidQuantity') : undefined,
      value: kind === 'other' && !worth ? t('invalidAmount') : undefined,
      price: (price.trim() !== '' && paid === null) || (accountId !== 0 && !paid) ? t('invalidAmount') : undefined,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;
    const known = COINS.find(([c]) => c === coinId);
    const fallback = kind === 'gold' ? t('gold') : kind === 'silver' ? t('silver') : (known?.[2] ?? coinId);
    const result = write((db) => db.transaction((tx) => {
      const saved = saveAsset(tx, {
        kind, name: name.trim() || fallback, weightMg: metal ? weightMg : null, karat: kind === 'gold' ? karat : null,
        fineness: kind === 'silver' ? fineness : null, purpose: metal ? purpose : 'investment', coinId: kind === 'crypto' ? coinId : null,
        symbol: kind === 'crypto' ? (known?.[1] ?? row?.symbol ?? coinId.toUpperCase()) : null, quantity: kind === 'crypto' ? amount : null,
        otherType: kind === 'other' ? otherType : null, zakatable, purchaseMinor: paid, purchaseDate, note: note.trim(),
      }, accountId || null, id);
      if (kind === 'other' && worth !== row?.minor) {
        addQuote(tx, { kind, assetKey: String(saved), price: minorToPlain(worth!, currency.exponent), karat: null, source: 'manual', quotedAt: Date.now() });
      }
      return saved;
    }));
    if (result.ok) { haptic('success'); back(); }
  };
  const remove = () => confirm(t, 'deleteAsset', 'deleteAssetBody', 'delete', () => {
    if (row && write((db) => deleteAsset(db, row)).ok) returnTo('/wealth');
  });

  const titles = { gold: 'addGold', silver: 'addSilver', crypto: 'addCrypto', other: 'addOther' } as const;
  return (
    <Screen title={t(id ? 'editAsset' : titles[kind])} footer={<SaveBar onSave={save} onDelete={id ? remove : undefined} />}>
      {header}
      {metal && (
        <>
          <Segmented value={purpose} onChange={setPurpose} options={[{ value: 'investment', label: t('investment') }, { value: 'jewelry', label: t('jewelry') }]} />
          <Input label={t('weight')} value={weight} onChangeText={setWeight} keyboardType="decimal-pad" suffix={t('gramsShort')} error={errors.weight} placeholder="0" />
          <View style={{ gap: space.sm }}>
            <Text variant="label">{t(kind === 'gold' ? 'karat' : 'purity')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {kind === 'gold'
                ? karats.map((k) => <Chip key={k} label={t('karatN', { n: k })} selected={k === karat} onPress={() => setKarat(k)} />)
                : finenesses.map((f) => <Chip key={f} label={finenessPercent(f)} selected={f === fineness} onPress={() => setFineness(f)} />)}
            </View>
          </View>
          <LivePrice
            key={kind}
            kind={kind}
            assetKey={kind}
            label={t(kind === 'gold' ? 'gold18PerGram' : 'silver925PerGram')}
            // The shown price is for 18K or 925, so no estimate for another purity.
            amount={(kind === 'gold' ? karat === GOLD_KARAT : fineness === SILVER_925) ? parsedAmount(normalizeDecimalInput(weight)) : null}
          />
        </>
      )}
      {kind === 'crypto' && (
        <>
          <Select label={t('coin')} value={coin} options={coinOptions} onChange={setCoin} />
          <Input label={t('quantity')} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" error={errors.quantity} placeholder="0" />
          <LivePrice key={coin} kind="crypto" assetKey={coin} label={t('pricePerCoin')} amount={parsedAmount(normalizeDecimalInput(quantity))} />
        </>
      )}
      {kind === 'other' && (
        <>
          <Select label={t('type')} value={otherType} options={OTHER_TYPES.map(([v, label, icon]) => ({ value: v, label: t(label), icon }))} onChange={setOtherType} />
          <AmountInput label={t('currentValue')} value={value} onChangeText={setValue} error={errors.value} placeholder="0" />
        </>
      )}
      <Input label={t(kind === 'other' ? 'name' : 'nameOptional')} value={name} onChangeText={setName} error={errors.name} placeholder={t('assetNameHint')} maxLength={60} />
      <AmountInput label={t('pricePaid')} value={price} onChangeText={setPrice} error={errors.price} hint={t('pricePaidHint')} placeholder="0" />
      <DateInput label={t('purchaseDate')} value={purchaseDate} onChange={(d) => d && setPurchaseDate(d)} max={today} />
      <Select label={t('paidFrom')} value={accountId} options={[{ value: 0, label: t('alreadyOwned'), note: t('alreadyOwnedNote') }, ...accounts]} onChange={setAccountId} />
      <Card padded={false}><Toggle label={t('countForZakat')} note={t(kind === 'other' ? 'countForZakatOther' : 'countForZakatNote')} value={zakatable} onChange={setZakatable} /></Card>
      <Input label={t('note')} value={note} onChangeText={setNote} maxLength={200} />
    </Screen>
  );
};
