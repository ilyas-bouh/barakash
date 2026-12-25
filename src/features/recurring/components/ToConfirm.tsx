import { View } from 'react-native';
import { haptic, useApp, write } from '@/core/app';
import { useDb } from '@/core/store';
import { Button, Card, Section, space, Text } from '@/ui';
import { resolveNext, rulesToConfirm } from '../data/recurring';

/** Repeating entries that are due and wait for the user's answer. */
export const ToConfirm = () => {
  const { t, today, money, date } = useApp();
  const waiting = useDb((db) => rulesToConfirm(db, today), [today]);
  const resolve = (id: number, action: 'post' | 'skip') => {
    if (write((db) => resolveNext(db, id, action)).ok) haptic('success');
  };
  if (!waiting.length) return null;
  return (
    <Section title={t('toConfirm')}>
      {waiting.map((r) => (
        <Card key={r.id}>
          <Text variant="strong">{r.name}</Text>
          <Text tone="muted">{`${money(r.amountMinor)} \u00b7 ${date(r.nextDate!)}`}</Text>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button grow kind="soft" label={t('skip')} onPress={() => resolve(r.id, 'skip')} />
            <Button grow label={t('record')} onPress={() => resolve(r.id, 'post')} />
          </View>
        </Card>
      ))}
    </Section>
  );
};
