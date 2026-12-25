import { createHash } from 'crypto';
import { createTestDb } from '@/core/db/testDb';
import type { AppDb } from '@/core/db/types';
import { listAccounts, saveAccount } from '@/features/accounts/data/accounts';
import { loadBudget, moveMoney, saveEnvelope } from '@/features/budget/data/budget';
import { addJarEntry, listJars, saveJar } from '@/features/jars/data/jars';
import { getSettings, updateSettings } from '@/features/settings/data/settings';
import { listCategories } from '@/features/transactions/data/categories';
import { listTransactions, saveTransaction } from '@/features/transactions/data/transactions';
import { backupRules, createBackup, deleteAllData, restoreBackup } from '../data/backup';
import { checkBackup, type BackupFile } from '../logic/validate';

const TODAY = '2027-03-15';
const hash = async (text: string) => createHash('sha256').update(text).digest('hex');
const check = (text: string) => checkBackup(text, backupRules(), 1, hash);
const resign = async (text: string, edit: (file: BackupFile) => void) => {
  const file = JSON.parse(text) as BackupFile;
  edit(file);
  file.checksum = await hash(JSON.stringify(file.tables));
  return JSON.stringify(file);
};

let db: AppDb;
let text: string;
beforeEach(async () => {
  db = createTestDb();
  const bank = saveAccount(db, { name: 'Bank', type: 'bank', icon: 'cash', color: '#000000', openingMinor: 500_000, openingDate: TODAY, inBudget: true });
  const [category] = listCategories(db).filter((c) => c.kind === 'expense');
  saveEnvelope(db, category.id, 20_000, true, TODAY);
  moveMoney(db, null, category.id, 10_000, TODAY);
  saveTransaction(db, { type: 'expense', amountMinor: 1_234, date: TODAY, accountId: bank, categoryId: category.id, note: 'قهوة "x"' });
  const jar = saveJar(db, { name: 'Eid', icon: 'sheep', color: '#000000', targetMinor: 100, deadline: null, reminderDay: null });
  addJarEntry(db, { jarId: jar, accountId: bank, type: 'deposit', amountMinor: 50, date: TODAY });
  text = await createBackup(db, 1, hash, new Date(0));
});

test('restoring a backup brings back exactly the same data', async () => {
  const target = createTestDb();
  updateSettings(target, { fingerprintLock: true });
  const result = await check(text);
  if (!result.ok) throw new Error(result.problem);
  restoreBackup(target, result.file);
  expect(listTransactions(target)).toEqual(listTransactions(db));
  expect(listAccounts(target, TODAY)).toEqual(listAccounts(db, TODAY));
  expect(listJars(target)).toEqual(listJars(db));
  expect(loadBudget(target, TODAY).leftToAssign).toBe(loadBudget(db, TODAY).leftToAssign);
  expect(getSettings(target).fingerprintLock).toBe(true);
});

test('refuses files that are not backups, are damaged, or come from a newer app', async () => {
  expect(await check('hello')).toEqual({ ok: false, problem: 'notJson' });
  expect(await check('{"a":1}')).toEqual({ ok: false, problem: 'notBackup' });
  expect(await check(text.replace('"Bank"', '"Tank"'))).toEqual({ ok: false, problem: 'damaged' });
  expect(await check(await resign(text, (f) => { f.schema = 99; }))).toEqual({ ok: false, problem: 'newer' });
});

test('refuses wrong types, unknown tables and missing fields', async () => {
  const edits: ((f: BackupFile) => void)[] = [
    (f) => { f.tables.transactions[0].amountMinor = 12.5; },
    (f) => { f.tables.transactions[0].amountMinor = '1234'; },
    (f) => { f.tables.evil = []; },
    (f) => { delete f.tables.accounts[0].name; },
    (f) => { f.tables.settings = []; },
  ];
  for (const edit of edits) expect(await check(await resign(text, edit))).toEqual({ ok: false, problem: 'invalidData' });
});

test('a restore that fails half way changes nothing', async () => {
  const broken = await check(await resign(text, (f) => { f.tables.transactions[0].accountId = 999; }));
  if (!broken.ok) throw new Error(broken.problem);
  const before = listTransactions(db);
  expect(() => restoreBackup(db, broken.file)).toThrow();
  expect(listTransactions(db)).toEqual(before);
  expect(listJars(db)).toHaveLength(1);
});

test('deleting all data returns the app to its first state', () => {
  deleteAllData(db);
  expect(listAccounts(db, TODAY)).toHaveLength(0);
  expect(listTransactions(db)).toHaveLength(0);
  expect(listCategories(db)).toHaveLength(16);
  expect(getSettings(db).onboarded).toBe(false);
});
