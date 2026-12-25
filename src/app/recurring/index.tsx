import { useApp } from '@/core/app';
import { go } from '@/core/routes';
import { useDb } from '@/core/store';
import { RuleRow } from '@/features/recurring/components/RuleRow';
import { listRules } from '@/features/recurring/data/recurring';
import { listCategories } from '@/features/transactions/data/categories';
import { Button, Empty, List, Row, Screen, Text } from '@/ui';

export default function Recurring() {
  const { t } = useApp();
  const rules = useDb((db) => listRules(db, 'standard'));
  const subscriptions = useDb((db) => listRules(db, 'subscription').length);
  const categories = useDb((db) => new Map(listCategories(db, true).map((c) => [c.id, c])));
  const add = () => go('/recurring/edit');
  return (
    <Screen title={t('recurring')} footer={rules.length ? <Button icon="plus" label={t('addRecurring')} onPress={add} /> : undefined}>
      <Text tone="muted">{t('recurringHelp')}</Text>
      {rules.length ? <List>{rules.map((r) => <RuleRow key={r.id} rule={r} category={categories.get(r.categoryId ?? 0)} />)}</List>
        : <Empty icon="calendar-refresh-outline" title={t('noRecurring')} body={t('noRecurringBody')} action={t('addRecurring')} onAction={add} />}
      <List>{[<Row key="s" icon="calendar-sync-outline" title={t('subscriptions')} value={String(subscriptions)} chevron onPress={() => go('/subscriptions')} />]}</List>
    </Screen>
  );
}
