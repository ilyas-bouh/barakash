import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import { useState } from 'react';
import { Alert } from 'react-native';
import { haptic, useApp } from '@/core/app';
import { type ISODate } from '@/core/dates/dates';
import { db } from '@/core/db/client';
import { share, writeTemporary } from '@/core/files';
import type { StringKey } from '@/core/i18n/translate';
import { go } from '@/core/routes';
import { useDb } from '@/core/store';
import { useAccountOptions } from '@/features/accounts/components/useAccountOptions';
import { buildExport, type ExportFormat } from '@/features/export/data/exportFile';
import { listCategories } from '@/features/transactions/data/categories';
import { listTransactions, type TransactionFilter } from '@/features/transactions/data/transactions';
import { Button, Card, DateInput, List, Row, Screen, Section, Segmented, Select, Text } from '@/ui';

const NOTE: Record<ExportFormat, StringKey> = { csv: 'csvNote', xlsx: 'xlsxNote', pdf: 'pdfNote', json: 'jsonNote' };

export default function Export() {
  const app = useApp();
  const { t, today, categoryName } = app;
  const { options: accounts } = useAccountOptions();
  const categories = useDb((d) => listCategories(d, true));
  const [format, setFormat] = useState<ExportFormat>('xlsx');
  const [from, setFrom] = useState<ISODate | null>(null);
  const [to, setTo] = useState<ISODate | null>(null);
  const [accountId, setAccountId] = useState<number>(0);
  const [categoryId, setCategoryId] = useState<number>(0);
  const [busy, setBusy] = useState(false);
  const filter: TransactionFilter = { from: from ?? undefined, to: to ?? undefined, accountId: accountId || undefined, categoryId: categoryId || undefined };
  const count = useDb((d) => listTransactions(d, filter, 1_000_000).length, [from, to, accountId, categoryId]);
  const badRange = from !== null && to !== null && to < from;

  const run = async () => {
    setBusy(true);
    try {
      const { content } = buildExport(db, format, filter, app);
      const name = `barakash-${today}.${format}`;
      let file: File;
      if (content.kind === 'html') {
        const printed = await Print.printToFileAsync({ html: content.html });
        file = new File(Paths.cache, name);
        if (file.exists) file.delete();
        await new File(printed.uri).move(file);
      } else {
        file = writeTemporary(name, content.kind === 'text' ? content.text : content.bytes);
      }
      haptic('success');
      await share(file, format, t('export'));
    } catch (error) {
      console.error(error);
      Alert.alert(t('errorTitle'), t('exportFailed'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen title={t('export')} footer={<Button icon="export-variant" label={t(busy ? 'preparing' : 'exportAndShare')} busy={busy} disabled={badRange} onPress={run} />}>
      <Segmented value={format} onChange={setFormat} options={[{ value: 'xlsx', label: 'Excel' }, { value: 'pdf', label: 'PDF' }, { value: 'csv', label: 'CSV' }, { value: 'json', label: 'JSON' }]} />
      <Text tone="muted">{t(NOTE[format])}</Text>
      <Section title={t('filters')}>
        <DateInput label={t('from')} value={from} onChange={setFrom} optional max={today} />
        <DateInput label={t('to')} value={to} onChange={setTo} optional max={today} error={badRange ? t('endBeforeStart') : null} />
        <Select label={t('account')} value={accountId} options={[{ value: 0, label: t('allAccounts') }, ...accounts]} onChange={setAccountId} />
        <Select label={t('category')} value={categoryId} options={[{ value: 0, label: t('allCategories') }, ...categories.map((c) => ({ value: c.id, label: categoryName(c), icon: c.icon, color: c.color }))]} onChange={setCategoryId} />
      </Section>
      <Card><Text>{t('transactionsIncluded', { n: count })}</Text></Card>
      <List>{[<Row key="b" icon="backup-restore" title={t('backup')} subtitle={t('exportIsNotBackup')} chevron onPress={() => go('/backup')} />]}</List>
    </Screen>
  );
}
