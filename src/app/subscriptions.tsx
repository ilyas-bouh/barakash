import { useApp } from '@/core/app';
import { go } from '@/core/routes';
import { useDb } from '@/core/store';
import { RuleRow } from '@/features/recurring/components/RuleRow';
import { listRules } from '@/features/recurring/data/recurring';
import { yearlyCost } from '@/features/recurring/logic/recurring';
import { listCategories } from '@/features/transactions/data/categories';
import { Button, Card, Empty, Line, List, Money, Screen, Section, Text } from '@/ui';

export default function Subscriptions() {
  const { t, money } = useApp();
  const rules = useDb((db) => listRules(db, 'subscription'));
  const categories = useDb((db) => new Map(listCategories(db, true).map((c) => [c.id, c])));
  const active = rules.filter((r) => r.active && r.nextDate);
  const stopped = rules.filter((r) => !active.includes(r));
  const yearly = active.reduce((s, r) => s + yearlyCost(r.amountMinor, r), 0);
  const add = () => go('/recurring/edit', { kind: 'subscription' });
  return (
    <Screen title={t('subscriptions')} footer={rules.length ? <Button icon="plus" label={t('addSubscription')} onPress={add} /> : undefined}>
      {!rules.length && <Empty icon="calendar-sync-outline" title={t('noSubscriptions')} body={t('noSubscriptionsBody')} action={t('addSubscription')} onAction={add} />}
      {active.length > 0 && (
        <>
          <Card>
            <Text variant="label" tone="muted">{t('perMonth')}</Text>
            <Money minor={Math.round(yearly / 12)} variant="hero" />
            <Line label={t('perYear')} value={money(yearly)} />
          </Card>
          <Section title={t('activeSubscriptions')}>
            <List>{active.map((r) => <RuleRow key={r.id} rule={r} category={categories.get(r.categoryId ?? 0)} />)}</List>
          </Section>
        </>
      )}
      {stopped.length > 0 && (
        <Section title={t('pausedOrEnded')}>
          <List>{stopped.map((r) => <RuleRow key={r.id} rule={r} category={categories.get(r.categoryId ?? 0)} />)}</List>
        </Section>
      )}
    </Screen>
  );
}
