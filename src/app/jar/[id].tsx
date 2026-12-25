import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { confirm, useApp, write } from '@/core/app';
import { go, returnTo, toId } from '@/core/routes';
import { useDb } from '@/core/store';
import { listAccounts } from '@/features/accounts/data/accounts';
import { closeJar, deleteJarEntry, jarHistory, listJars } from '@/features/jars/data/jars';
import { planJar } from '@/features/jars/logic/jars';
import { Bar, Button, Card, Empty, IconButton, Line, List, Money, Notice, Row, Screen, Section, space, Text, Tile } from '@/ui';

export default function JarDetail() {
  const id = toId(useLocalSearchParams<{ id: string }>().id);
  const { t, today, money, date } = useApp();
  const jar = useDb((db) => listJars(db, true).find((j) => j.id === id), [id]);
  const history = useDb((db) => (id ? jarHistory(db, id) : []), [id]);
  const accounts = useDb((db) => new Map(listAccounts(db, today).map((a) => [a.id, a.name])), [today]);
  if (!jar) return <Screen title=""><Empty icon="piggy-bank-outline" title={t('notFound')} body={t('notFoundBody')} /></Screen>;
  const plan = planJar(jar.saved, jar.targetMinor, jar.deadline, today);
  const close = () => confirm(t, 'closeJar', 'closeJarBody', 'closeJar', () => {
    if (write((db) => closeJar(db, jar.id, today)).ok) returnTo('/budget');
  });
  const removeEntry = (entryId: number) => confirm(t, 'deleteEntry', 'deleteEntryBody', 'delete', () => { write((db) => deleteJarEntry(db, entryId)); });
  return (
    <Screen title={jar.name} right={() => <IconButton icon="pencil-outline" label={t('edit')} onPress={() => go('/jar/edit', { id })} />}>
      <Card style={{ alignItems: 'center' }}>
        <Tile icon={jar.icon} color={jar.color} size={72} />
        <Money minor={jar.saved} variant="hero" />
        <Text tone="muted" center>{t('ofTarget', { percent: plan.percent, target: money(jar.targetMinor) })}</Text>
        <View style={{ alignSelf: 'stretch', gap: space.sm }}>
          <Bar value={plan.percent / 100} height={7} end="dot" />
          {!plan.reached && <Line label={t('remaining')} value={money(plan.remaining)} />}
          {jar.deadline && <Line label={t('deadline')} value={date(jar.deadline)} />}
          {plan.monthly !== null && <Line strong label={t('saveEachMonth')} value={money(plan.monthly)} tone="primary" />}
        </View>
      </Card>
      {plan.reached && <Notice tone="primary" icon="party-popper">{t('jarReachedNote')}</Notice>}
      {plan.overdue && <Notice>{t('jarOverdueNote')}</Notice>}
      {!jar.archived && (
        <>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button grow label={t('putAside')} onPress={() => go('/jar/entry', { jarId: jar.id, type: 'deposit' })} />
            {jar.saved > 0 && <Button grow kind="soft" label={t('takeOut')} onPress={() => go('/jar/entry', { jarId: jar.id, type: 'withdrawal' })} />}
          </View>
          {jar.saved > 0 && <Button kind="soft" icon="cart-outline" label={t('spendFromJar')} onPress={() => go('/transaction/new', { jarId: jar.id })} />}
        </>
      )}
      <Section title={t('history')}>
        {history.length ? (
          <List>
            {history.map((h) => (
              <Row
                key={h.id}
                icon={h.type === 'deposit' ? 'arrow-down-circle-outline' : 'arrow-up-circle-outline'}
                title={h.note || t(h.transactionId ? 'spentFromJar' : h.type === 'deposit' ? 'putAside' : 'takeOut')}
                subtitle={`${date(h.date)} \u00b7 ${accounts.get(h.accountId) ?? ''}`}
                value={money(h.type === 'deposit' ? h.amountMinor : -h.amountMinor, { signed: true })}
                valueTone={h.type === 'deposit' ? 'success' : 'ink'}
                onPress={h.transactionId ? () => go(`/transaction/${h.transactionId}`) : undefined}
                trailing={h.transactionId || jar.archived ? undefined : <IconButton icon="trash-can-outline" label={t('delete')} tone="muted" onPress={() => removeEntry(h.id)} />}
              />
            ))}
          </List>
        ) : <Empty icon="history" title={t('noHistory')} body={t('jarNoHistoryBody')} />}
      </Section>
      {!jar.archived && <Button kind="plain" label={t('closeJar')} onPress={close} />}
    </Screen>
  );
}
