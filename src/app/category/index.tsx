import { useState } from 'react';
import { useApp } from '@/core/app';
import { go } from '@/core/routes';
import { useDb } from '@/core/store';
import { listCategories } from '@/features/transactions/data/categories';
import { Button, List, Row, Screen, Segmented, Tile } from '@/ui';

export default function Categories() {
  const { t, categoryName } = useApp();
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const all = useDb((db) => listCategories(db, true).filter((c) => c.kind === kind), [kind]);
  return (
    <Screen title={t('categories')} footer={<Button icon="plus" label={t('newCategory')} onPress={() => go('/category/edit', { kind })} />}>
      <Segmented value={kind} onChange={setKind} options={[{ value: 'expense', label: t('expense') }, { value: 'income', label: t('income') }]} />
      <List>
        {all.map((c) => (
          <Row key={c.id} leading={<Tile size={42} icon={c.icon} color={c.color} />} title={categoryName(c)} subtitle={c.archived ? t('archived') : undefined} chevron onPress={() => go('/category/edit', { id: c.id })} />
        ))}
      </List>
    </Screen>
  );
}
