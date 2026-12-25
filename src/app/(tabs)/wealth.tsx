import { useState } from 'react';
import { useApp } from '@/core/app';
import { back, go } from '@/core/routes';
import { useDb } from '@/core/store';
import { listAccounts } from '@/features/accounts/data/accounts';
import { AssetRow } from '@/features/assets/components/AssetRow';
import { listAssets } from '@/features/assets/data/assets';
import { DebtRow } from '@/features/debts/components/DebtRow';
import { listDebts } from '@/features/debts/data/debts';
import { JarRow } from '@/features/jars/components/JarRow';
import { listJars } from '@/features/jars/data/jars';
import { loadNetWorth } from '@/features/networth/data/networth';
import { netWorthOn } from '@/features/networth/logic/networth';
import { Button, Card, CountUp, Empty, IconButton, Line, List, OptionSheet, Row, Section, TabScreen, Text, Tile } from '@/ui';

export default function Wealth() {
  const { t, today, money, currency } = useApp();
  const [adding, setAdding] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const accounts = useDb((db) => listAccounts(db, today), [today]);
  const jars = useDb((db) => listJars(db));
  const assets = useDb((db) => listAssets(db, today, currency.exponent, true), [today, currency.exponent]);
  const debts = useDb((db) => listDebts(db));
  const worth = useDb((db) => netWorthOn(loadNetWorth(db, currency.exponent), today), [today, currency.exponent]);
  const open = accounts.filter((a) => !a.archived);
  const held = assets.filter((a) => !a.disposedDate);
  const owedToMe = debts.filter((d) => d.direction === 'owed_to_me' && d.remaining > 0);
  const iOwe = debts.filter((d) => d.direction === 'i_owe' && d.remaining > 0);
  const done = [
    ...accounts.filter((a) => a.archived).map((a) => <Row key={`a${a.id}`} icon="archive-outline" title={a.name} subtitle={t('archived')} value={money(a.balance)} onPress={() => go(`/account/${a.id}`)} />),
    ...assets.filter((a) => a.disposedDate).map((a) => <AssetRow key={`s${a.id}`} asset={a} />),
    ...debts.filter((d) => d.remaining <= 0).map((d) => <DebtRow key={`d${d.id}`} debt={d} />),
  ];
  const groups = [
    { value: 'cash', label: t('cashAndAccounts'), amount: worth.cash }, { value: 'gold', label: t('gold'), amount: worth.gold },
    { value: 'silver', label: t('silver'), amount: worth.silver }, { value: 'crypto', label: t('crypto'), amount: worth.crypto },
    { value: 'other', label: t('otherAssets'), amount: worth.other }, { value: 'owed', label: t('owedToMe'), amount: worth.owedToMe },
    { value: 'owe', label: t('iOwe'), amount: -worth.iOwe },
  ].filter((g) => g.amount !== 0);

  return (
    <TabScreen
      title={t('tabWealth')}
      onBack={back}
      actions={
        <>
          <IconButton icon="tag-outline" label={t('prices')} onPress={() => go('/prices')} />
          <IconButton icon="plus" label={t('add')} onPress={() => setAdding(true)} />
        </>
      }
    >
      <Card>
        <Text variant="label" tone="muted">{t('netWorth')}</Text>
        <CountUp minor={worth.total} variant="hero" adjustsFontSizeToFit numberOfLines={1} />
        {groups.map((g) => <Line key={g.value} label={g.label} value={money(g.amount)} />)}
      </Card>
      <Section title={t('accounts')} action={open.length ? { label: t('add'), onPress: () => go('/account/edit') } : undefined}>
        {open.length ? (
          <List>
            {open.map((a) => <Row key={a.id} leading={<Tile size={42} icon={a.icon} color={a.color} />} title={a.name} subtitle={a.inJars ? t('inJarsAmount', { amount: money(a.inJars, { trim: true }) }) : t(a.type)} value={money(a.balance)} valueTone={a.balance < 0 ? 'danger' : 'ink'} onPress={() => go(`/account/${a.id}`)} />)}
          </List>
        ) : <Empty icon="wallet-plus-outline" title={t('noAccounts')} body={t('noAccountsBody')} action={t('addAccount')} onAction={() => go('/account/edit')} />}
      </Section>
      <Section title={t('jars')} action={jars.length ? { label: t('add'), onPress: () => go('/jar/edit') } : undefined}>
        {jars.length ? <List>{jars.map((j) => <JarRow key={j.id} jar={j} />)}</List>
          : <Empty icon="piggy-bank-outline" title={t('noJars')} body={t('noJarsBody')} action={t('addJar')} onAction={() => go('/jar/edit')} />}
      </Section>
      <Section title={t('assets')} action={held.length ? { label: t('add'), onPress: () => setAdding(true) } : undefined}>
        {held.length ? <List>{held.map((a) => <AssetRow key={a.id} asset={a} />)}</List>
          : <Empty icon="gold" title={t('noAssets')} body={t('noAssetsBody')} action={t('addAsset')} onAction={() => setAdding(true)} />}
      </Section>
      <Section title={t('debts')} action={owedToMe.length + iOwe.length ? { label: t('add'), onPress: () => go('/debt/edit') } : undefined}>
        {owedToMe.length > 0 && <><Text variant="label" tone="muted">{t('owedToMe')}</Text><List>{owedToMe.map((d) => <DebtRow key={d.id} debt={d} />)}</List></>}
        {iOwe.length > 0 && <><Text variant="label" tone="muted">{t('iOwe')}</Text><List>{iOwe.map((d) => <DebtRow key={d.id} debt={d} />)}</List></>}
        {owedToMe.length + iOwe.length === 0 && <Empty icon="handshake-outline" title={t('noDebts')} body={t('noDebtsBody')} action={t('addDebt')} onAction={() => go('/debt/edit')} />}
      </Section>
      {done.length > 0 && (showDone ? <Section title={t('finished')}><List>{done}</List></Section>
        : <Button kind="plain" label={t('showFinished', { n: done.length })} onPress={() => setShowDone(true)} />)}
      <OptionSheet
        visible={adding}
        title={t('add')}
        options={[
          { value: '/account/edit', label: t('account'), icon: 'wallet-outline' },
          { value: '/asset/edit?kind=gold', label: t('gold'), icon: 'gold' },
          { value: '/asset/edit?kind=silver', label: t('silver'), icon: 'circle-multiple-outline' },
          { value: '/asset/edit?kind=crypto', label: t('crypto'), icon: 'bitcoin' },
          { value: '/asset/edit?kind=other', label: t('otherAsset'), note: t('otherAssetNote'), icon: 'home-city-outline' },
          { value: '/jar/edit', label: t('jar'), icon: 'piggy-bank-outline' },
          { value: '/debt/edit?direction=owed_to_me', label: t('owedToMe'), icon: 'account-arrow-left-outline' },
          { value: '/debt/edit?direction=i_owe', label: t('iOwe'), icon: 'account-arrow-right-outline' },
          { value: '/recurring/edit?kind=subscription', label: t('subscription'), icon: 'calendar-sync-outline' },
        ]}
        onSelect={(path) => go(path)}
        onClose={() => setAdding(false)}
      />
    </TabScreen>
  );
}
