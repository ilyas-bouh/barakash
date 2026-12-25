import { eq, getTableColumns } from 'drizzle-orm';
import type { SQLiteTable } from 'drizzle-orm/sqlite-core';
import * as s from '@/core/db/schema';
import { seedDatabase } from '@/core/db/seed';
import type { AppDb } from '@/core/db/types';
import { getSettings } from '@/features/settings/data/settings';
import { BACKUP_FORMAT, type BackupFile, type Row, type TableRules } from '../logic/validate';

/** Parents before children, so foreign keys hold while rows are inserted. */
const TABLES: [string, SQLiteTable][] = [
  ['settings', s.settings], ['accounts', s.accounts], ['categories', s.categories], ['jars', s.jars], ['assets', s.assets], ['debts', s.debts],
  ['recurringRules', s.recurringRules], ['transactions', s.transactions], ['jarEntries', s.jarEntries], ['debtPayments', s.debtPayments],
  ['budgetPeriods', s.budgetPeriods], ['envelopeSettings', s.envelopeSettings], ['envelopeMoves', s.envelopeMoves], ['budgetAlerts', s.budgetAlerts],
  ['priceQuotes', s.priceQuotes], ['hawlCycles', s.hawlCycles], ['zakatCalculations', s.zakatCalculations], ['zakatPayments', s.zakatPayments],
];

export const backupRules = (): TableRules =>
  Object.fromEntries(TABLES.map(([name, table]) => [
    name,
    Object.fromEntries(Object.entries(getTableColumns(table)).map(([key, c]) => [
      key, { type: c.dataType as 'number' | 'string' | 'boolean', required: c.notNull && !c.hasDefault },
    ])),
  ]));

export const createBackup = async (db: AppDb, schema: number, hash: (text: string) => Promise<string>, now: Date): Promise<string> => {
  const tables = db.transaction((tx) => Object.fromEntries(TABLES.map(([name, table]) => [name, tx.select().from(table).all() as Row[]])));
  const file: BackupFile = {
    app: 'barakash', kind: 'backup', format: BACKUP_FORMAT, schema, createdAt: now.toISOString(), checksum: await hash(JSON.stringify(tables)), tables,
  };
  return JSON.stringify(file);
};

const clear = (tx: AppDb) => {
  for (const [, table] of [...TABLES].reverse()) tx.delete(table).run();
};

/** Replaces everything in one transaction: if any row is refused, nothing changes. */
export const restoreBackup = (db: AppDb, file: BackupFile) =>
  db.transaction((tx) => {
    const { fingerprintLock, pinLock } = getSettings(tx);
    clear(tx);
    for (const [name, table] of TABLES) {
      const rows = file.tables[name] ?? [];
      for (let i = 0; i < rows.length; i += 200) tx.insert(table).values(rows.slice(i, i + 200)).run();
    }
    // App lock belongs to this phone, not to the backup.
    tx.update(s.settings).set({ fingerprintLock, pinLock }).where(eq(s.settings.id, 1)).run();
  });

export const deleteAllData = (db: AppDb) =>
  db.transaction((tx) => {
    clear(tx);
    seedDatabase(tx);
  });
