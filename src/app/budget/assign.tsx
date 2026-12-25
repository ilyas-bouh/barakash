import { useState } from 'react';
import { haptic, useApp, write } from '@/core/app';
import { minorToPlain, parseAmount } from '@/core/money/money';
import { back } from '@/core/routes';
import { useDb } from '@/core/store';
import { loadBudget, moveMoney } from '@/features/budget/data/budget';
import { listCategories } from '@/features/transactions/data/categories';
import { AmountInput, Button, Card, Line, Notice, SaveBar, Screen, Text } from '@/ui';

/** Gives money a job. Amounts typed here are added to what each envelope already holds. */
export default function Assign() {
  const { t, today, money, currency, categoryName } = useApp();
  const budget = useDb((db) => loadBudget(db, today), [today]);
  const categories = useDb((db) => listCategories(db).filter((c) => c.kind === 'expense'));
  const [amounts, setAmounts] = useState<Record<number, string>>({});
  const parsed = categories.map((c) => {
    const text = amounts[c.id]?.trim() ?? '';
    return { id: c.id, value: text === '' ? 0 : parseAmount(text, currency.exponent) };
  });
  const invalid = parsed.some((p) => p.value === null);
  const total = parsed.reduce((s, p) => s + (p.value ?? 0), 0);
  const left = budget.leftToAssign - total;

  const fillLimits = () => {
    let remaining = Math.max(budget.leftToAssign, 0);
    const next: Record<number, string> = {};
    for (const c of categories) {
      const e = budget.envelopes.get(c.id)!;
      if (e.limit === null) continue;
      // What the envelope still needs so that spending up to its limit is covered.
      const covered = e.funded ? e.available + e.spent : 0;
      const missing = Math.min(Math.max(e.limit - covered, 0), remaining);
      if (missing > 0) next[c.id] = minorToPlain(missing, currency.exponent);
      remaining -= missing;
    }
    setAmounts(next);
  };
  const save = () => {
    const result = write((db) => db.transaction((tx) => {
      for (const p of parsed) if (p.value) moveMoney(tx, null, p.id, p.value, today);
    }));
    if (result.ok) { haptic('success'); back(); }
  };
  const limits = categories.some((c) => budget.envelopes.get(c.id)!.limit !== null);
  return (
    <Screen title={t('assignMoney')} footer={<SaveBar label={t('assignAmount', { amount: money(total) })} onSave={save} disabled={total === 0 || invalid} />}>
      <Card>
        <Line strong label={t('leftToAssign')} value={money(left)} tone={left < 0 ? 'danger' : 'primary'} />
        <Text variant="caption" tone="muted">{t('assignHelp')}</Text>
        {limits && budget.leftToAssign > 0 && <Button kind="soft" icon="auto-fix" label={t('fillToLimits')} onPress={fillLimits} />}
      </Card>
      {left < 0 && <Notice>{t('assignedTooMuch')}</Notice>}
      {categories.map((c) => {
        const e = budget.envelopes.get(c.id)!;
        const holds = t('inEnvelope', { amount: money(e.available, { trim: true }) });
        return (
          <AmountInput
            key={c.id}
            label={categoryName(c)}
            value={amounts[c.id] ?? ''}
            placeholder="0"
            onChangeText={(v) => setAmounts((a) => ({ ...a, [c.id]: v }))}
            error={parsed.find((p) => p.id === c.id)?.value === null ? t('invalidAmount') : null}
            hint={e.limit === null ? holds : `${holds} \u00b7 ${t('limitIs', { amount: money(e.limit, { trim: true }) })}`}
          />
        );
      })}
    </Screen>
  );
}
