import { useState } from 'react';
import { View } from 'react-native';
import { useApp } from '@/core/app';
import { go } from '@/core/routes';
import { useDb } from '@/core/store';
import { EnvelopeRow } from '@/features/budget/components/EnvelopeRow';
import { loadBudget } from '@/features/budget/data/budget';
import { spendingRoom } from '@/features/budget/logic/budget';
import { JarRow } from '@/features/jars/components/JarRow';
import { listJars } from '@/features/jars/data/jars';
import { listCategories } from '@/features/transactions/data/categories';
import { Bar, Button, Card, Empty, IconButton, Line, List, Money, Notice, Section, space, TabScreen, Text, useColors } from '@/ui';

export default function Budget() {
  const { t, today, money, date } = useApp();
  const colors = useColors();
  const [periodId, setPeriodId] = useState<number | undefined>();
  const budget = useDb((db) => loadBudget(db, today, periodId), [today, periodId]);
  const categories = useDb((db) => listCategories(db, true).filter((c) => c.kind === 'expense'));
  const jars = useDb((db) => listJars(db));
  const { period, periods, isCurrent, envelopes, leftToAssign } = budget;
  const index = periods.findIndex((p) => p.id === period.id);

  const shown = categories.filter((c) => {
    const e = envelopes.get(c.id)!;
    return !c.archived || e.spent > 0 || e.available !== 0;
  });
  const active = shown.filter((c) => spendingRoom(envelopes.get(c.id)!) !== null);
  const rest = shown.filter((c) => !active.includes(c));
  const planned = active.reduce((s, c) => s + Math.max(spendingRoom(envelopes.get(c.id)!)!, 0), 0);
  const used = active.reduce((s, c) => s + envelopes.get(c.id)!.spent, 0);
  const funded = shown.some((c) => envelopes.get(c.id)!.funded);

  return (
    <TabScreen
      title={t('goalsAndBudget')}
      onBack={() => go('/')}
      actions={<IconButton icon="shape-outline" label={t('categories')} onPress={() => go('/category')} />}
    >
      <Section title={t('jars')} action={{ label: t('addJar'), icon: 'plus', onPress: () => go('/jar/edit') }}>
        {jars.length ? <List>{jars.map((j) => <JarRow key={j.id} jar={j} />)}</List>
          : <Empty icon="piggy-bank-outline" title={t('noJars')} body={t('noJarsBody')} action={t('addJar')} onAction={() => go('/jar/edit')} />}
      </Section>

      <View style={{ gap: space.sm }}>
        <Section title={t('budgeting')} action={{ label: t('newCategory'), icon: 'plus', onPress: () => go('/category/edit', { kind: 'expense' }) }}>{null}</Section>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          {index > 0 ? <IconButton icon="chevron-left" label={t('previousMonth')} onPress={() => setPeriodId(periods[index - 1].id)} /> : <View style={{ width: 48 }} />}
          <Text variant="label">{`${date(period.start, 'short')} \u2013 ${date(period.end, 'medium')}`}</Text>
          {!isCurrent ? <IconButton icon="chevron-right" label={t('nextMonth')} onPress={() => setPeriodId(periods[index + 1].id)} /> : <View style={{ width: 48 }} />}
        </View>
        {active.length > 0 && (
        <Card>
          <Text variant="label" tone="muted">{t(used > planned ? 'overBudget' : 'leftToSpend')}</Text>
          <Money minor={Math.abs(planned - used)} variant="hero" tone={used > planned ? 'danger' : 'ink'} />
          <Bar value={planned > 0 ? used / planned : 1} color={used > planned ? colors.danger : undefined} height={7} end="line" />
          <Line label={t('spentOfPlanned')} value={`${money(used, { bare: true, trim: true })} / ${money(planned, { trim: true })}`} />
        </Card>
        )}
        {active.length > 0
          ? <List>{active.map((c) => <EnvelopeRow key={c.id} category={c} state={envelopes.get(c.id)!} periodId={period.id} />)}</List>
          : <Empty icon="chart-donut" title={t('noBudgets')} body={t('noBudgetsBody')} />}
      </View>

      {isCurrent && (
        <Section title={t('assignMoney')}>
          <Card>
            <Line label={t('leftToAssign')} value={money(leftToAssign)} strong tone={leftToAssign < 0 ? 'danger' : 'primary'} note={t('leftToAssignNote')} />
            {leftToAssign < 0 && <Notice tone="danger">{t('assignedTooMuch')}</Notice>}
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <Button grow kind="soft" label={t('assign')} onPress={() => go('/budget/assign')} />
              {funded && <Button grow kind="soft" label={t('moveMoney')} onPress={() => go('/budget/move')} />}
            </View>
          </Card>
        </Section>
      )}

      {rest.length > 0 && (
        <Section title={t('withoutLimit')}>
          <Text variant="caption" tone="muted">{t('withoutLimitNote')}</Text>
          <List>{rest.map((c) => <EnvelopeRow key={c.id} category={c} state={envelopes.get(c.id)!} periodId={period.id} />)}</List>
        </Section>
      )}
    </TabScreen>
  );
}
