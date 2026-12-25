import * as Crypto from 'expo-crypto';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { useState } from 'react';
import { Alert, I18nManager, View } from 'react-native';
import { reloadAppAsync } from 'expo';
import migrations from '@drizzle/migrations';
import { haptic, useApp, write } from '@/core/app';
import { toISODate } from '@/core/dates/dates';
import { db } from '@/core/db/client';
import { share, writeTemporary } from '@/core/files';
import type { StringKey } from '@/core/i18n/translate';
import { showToast } from '@/core/store';
import { backupRules, createBackup, restoreBackup } from '@/features/backup/data/backup';
import { checkBackup, type BackupFile, type BackupProblem } from '@/features/backup/logic/validate';
import { getSettings } from '@/features/settings/data/settings';
import { Button, Card, Line, Notice, Screen, Section, Sheet, space, Text } from '@/ui';

const hash = (text: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text);
const SCHEMA = migrations.journal.entries.length;
const PROBLEM: Record<BackupProblem, StringKey> = {
  notJson: 'backupNotJson', notBackup: 'backupNotOurs', newer: 'backupNewer', damaged: 'backupDamaged', invalidData: 'backupInvalid',
};
/** Copy of the data made just before the last restore, so it can be undone. */
const safetyFile = () => new File(Paths.document, 'before-restore.json');

export default function Backup() {
  const { t, date, today } = useApp();
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<BackupFile | null>(null);
  const [canUndo, setCanUndo] = useState(() => safetyFile().exists);

  const guarded = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      console.error(error);
      Alert.alert(t('errorTitle'), t('errorGeneric'));
    } finally {
      setBusy(false);
    }
  };
  const save = () => guarded(async () => {
    const file = writeTemporary(`barakash-backup-${today}.json`, await createBackup(db, SCHEMA, hash, new Date()));
    await share(file, 'json', t('backup'));
  });
  const open = async (text: string) => {
    const result = await checkBackup(text, backupRules(), SCHEMA, hash);
    if (result.ok) return setPreview(result.file);
    haptic('warning');
    Alert.alert(t('cannotRestore'), t(PROBLEM[result.problem]));
  };
  const choose = () => guarded(async () => {
    const picked = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'application/octet-stream', 'text/plain'], copyToCacheDirectory: true });
    if (!picked.canceled) await open(await new File(picked.assets[0].uri).text());
  });
  const undo = () => guarded(async () => open(await safetyFile().text()));

  const restore = () => guarded(async () => {
    if (!preview) return;
    const copy = await createBackup(db, SCHEMA, hash, new Date());
    const file = safetyFile();
    if (!file.exists) file.create();
    file.write(copy);
    if (!write((d) => restoreBackup(d, preview)).ok) return;
    setPreview(null);
    setCanUndo(true);
    haptic('success');
    showToast(t('restored'));
    const rtl = getSettings(db).language === 'ar';
    if (rtl !== I18nManager.isRTL) {
      I18nManager.allowRTL(rtl);
      I18nManager.forceRTL(rtl);
      await reloadAppAsync();
    }
  });
  const rows = (name: string) => preview?.tables[name]?.length ?? 0;
  return (
    <Screen title={t('backup')}>
      <Section title={t('saveBackup')}>
        <Card>
          <Text tone="muted">{t('saveBackupHelp')}</Text>
          <Button icon="content-save-outline" label={t('saveBackup')} busy={busy} onPress={save} />
        </Card>
        <Notice>{t('backupNotEncrypted')}</Notice>
      </Section>
      <Section title={t('restoreBackup')}>
        <Card>
          <Text tone="muted">{t('restoreHelp')}</Text>
          <Button kind="soft" icon="folder-open-outline" label={t('chooseFile')} busy={busy} onPress={choose} />
          {canUndo && <Button kind="plain" icon="undo" label={t('undoRestore')} busy={busy} onPress={undo} />}
        </Card>
      </Section>
      <Sheet visible={preview !== null} title={t('checkBeforeRestore')} onClose={() => setPreview(null)}>
        {preview && (
          <View style={{ padding: space.lg, gap: space.md }}>
            <Line label={t('backupDate')} value={date(toISODate(new Date(preview.createdAt)))} />
            <Line label={t('currency')} value={String(preview.tables.settings[0].currency)} />
            <Line label={t('accounts')} value={String(rows('accounts'))} />
            <Line label={t('transactions')} value={String(rows('transactions'))} />
            <Line label={t('jars')} value={String(rows('jars'))} />
            <Line label={t('assets')} value={String(rows('assets'))} />
            <Line label={t('debts')} value={String(rows('debts'))} />
            <Notice tone="danger">{t('restoreWarning')}</Notice>
            <Button kind="danger" label={t('replaceMyData')} busy={busy} onPress={restore} />
          </View>
        )}
      </Sheet>
    </Screen>
  );
}
