import { useState } from 'react';
import { View } from 'react-native';
import { confirm, haptic, useApp, write } from '@/core/app';
import { diffDays, toISODate, type ISODate } from '@/core/dates/dates';
import { requestNotifications } from '@/core/effects';
import { go } from '@/core/routes';
import { useDb } from '@/core/store';
import { breakHawl, completeHawl, listCalculations, openHawl, prefillZakat, startHawl, suggestHawl } from '@/features/zakat/data/zakat';
import { hawlDueDate } from '@/features/zakat/logic/hijri';
import { isPriceStale } from '@/features/zakat/logic/zakat';
import { Bar, Button, Card, DateInput, Empty, IconButton, Line, List, Notice, Row, Screen, Section, Sheet, space, Text } from '@/ui';

export default function ZakatHome() {
  const { t, today, money, date, hijri, currency, settings } = useApp();
  const hawl = useDb(openHawl);
  const suggestion = useDb((db) => suggestHawl(db, today, currency.exponent), [today, currency.exponent]);
  const history = useDb(listCalculations);
  const quotedAt = useDb((db) => prefillZakat(db, today, currency.exponent).goldQuotedAt, [today, currency.exponent]);
  const [now] = useState(() => Date.now());
  const [editing, setEditing] = useState(false);
  const [start, setStart] = useState<ISODate>(hawl?.startedOn ?? today);

  const begin = (day: ISODate, source: 'detected' | 'manual') => {
    if (!write((db) => startHawl(db, day, source, settings)).ok) return;
    haptic('success');
    setEditing(false);
    requestNotifications().catch(() => undefined);
  };
  const edit = () => { setStart(hawl?.startedOn ?? today); setEditing(true); };
  const total = hawl ? diffDays(hawl.startedOn, hawl.dueOn) : 1;
  const left = hawl ? diffDays(today, hawl.dueOn) : 0;
  return (
    <Screen
      title={t('zakat')}
      right={() => <IconButton icon="tune-variant" label={t('zakatOptions')} onPress={() => go('/zakat/options')} />}
      footer={<Button icon="calculator-variant-outline" label={t('calculateZakat')} onPress={() => go('/zakat/review')} />}
    >
      {quotedAt !== null && isPriceStale(quotedAt, now) && <Notice action={{ label: t('updatePrices'), onPress: () => go('/prices') }}>{t('priceStale', { date: date(toISODate(new Date(quotedAt))) })}</Notice>}
      <Section title={t('hawl')} action={hawl ? { label: t('correctDate'), onPress: edit } : undefined}>
        {hawl ? (
          <Card>
            <Text variant="label" tone="muted">{t('nextZakatDate')}</Text>
            <View>
              <Text variant="title">{hijri(hawl.dueOn)}</Text>
              <Text tone="muted">{date(hawl.dueOn, 'full')}</Text>
            </View>
            <Bar value={(total - left) / total} height={12} />
            <Text variant="label" tone={left <= 0 ? 'attention' : 'muted'}>{left <= 0 ? t('hawlComplete') : t('daysLeft', { n: left })}</Text>
            <Line label={t('hawlStarted')} value={date(hawl.startedOn)} note={hijri(hawl.startedOn)} />
            {left <= 0 && (
              <>
                <Text variant="caption" tone="muted">{t('nextHawlHelp')}</Text>
                <Button kind="soft" label={t('startNextHawl')} onPress={() => confirm(t, 'startNextHawl', 'startNextHawlBody', 'startNextHawl', () => { write((db) => completeHawl(db, hawl, settings)); })} />
              </>
            )}
          </Card>
        ) : (
          <Empty icon="calendar-star" title={t(suggestion === 'start' ? 'hawlReachedTitle' : 'hawlNoneTitle')} body={t(suggestion === 'start' ? 'hawlReachedBody' : 'hawlNoneBody')} action={t('setHawlDate')} onAction={edit} />
        )}
      </Section>
      {suggestion === 'below' && (
        <Notice action={{ label: t('restartHawl'), onPress: () => confirm(t, 'restartHawl', 'restartHawlBody', 'restartHawl', () => { write(breakHawl); }) }}>{t('belowNisabNote')}</Notice>
      )}
      <Section title={t('pastCalculations')}>
        {history.length ? (
          <List>
            {history.map((c) => (
              <Row
                key={c.id}
                icon={c.dueMinor > 0 && c.paid >= c.dueMinor ? 'check-circle-outline' : 'file-document-outline'}
                title={date(c.calculatedOn)}
                subtitle={[t(c.isEstimate ? 'estimate' : 'final'), c.dueMinor > 0 ? t('paidOf', { paid: money(c.paid, { trim: true }), due: money(c.dueMinor, { trim: true }) }) : t('belowNisab')].join(' \u00b7 ')}
                value={money(c.dueMinor)}
                chevron
                onPress={() => go(`/zakat/${c.id}`)}
              />
            ))}
          </List>
        ) : <Empty icon="calculator-variant-outline" title={t('noCalculations')} body={t('noCalculationsBody')} />}
      </Section>
      <Notice tone="primary">{t('zakatDisclaimer')}</Notice>
      <Sheet visible={editing} title={t('setHawlDate')} onClose={() => setEditing(false)}>
        <View style={{ padding: space.lg, gap: space.lg }}>
          <Text tone="muted">{t('hawlDateHelp')}</Text>
          <DateInput label={t('hawlStarted')} value={start} onChange={(d) => d && setStart(d)} max={today} hint={hijri(start)} />
          <Line label={t('nextZakatDate')} value={date(hawlDueDate(start, settings.zakatYear, settings.hijriOffset))} note={hijri(hawlDueDate(start, settings.zakatYear, settings.hijriOffset))} />
          <Button label={t('save')} onPress={() => begin(start, 'manual')} />
        </View>
      </Sheet>
    </Screen>
  );
}
