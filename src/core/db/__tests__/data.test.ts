import { eq } from 'drizzle-orm';
import { deleteAccount, listAccounts, saveAccount } from '@/features/accounts/data/accounts';
import { addQuote, deleteAsset, listAssets, saveAsset, sellAsset } from '@/features/assets/data/assets';
import { applyStartDay, collectAlerts, ensurePeriod, listPeriods, loadBudget, moveMoney, saveEnvelope } from '@/features/budget/data/budget';
import { addDebtPayment, deleteDebt, listDebts, saveDebt } from '@/features/debts/data/debts';
import { addJarEntry, closeJar, deleteJar, listJars, saveJar } from '@/features/jars/data/jars';
import { loadNetWorth } from '@/features/networth/data/networth';
import { netWorthOn } from '@/features/networth/logic/networth';
import { listRules, postDueRules, resolveNext, rulesToConfirm, saveRule, setRuleActive } from '@/features/recurring/data/recurring';
import { updateSettings } from '@/features/settings/data/settings';
import { listCategories, removeCategory } from '@/features/transactions/data/categories';
import { deleteTransaction, listTransactions, saveTransaction, totalOf } from '@/features/transactions/data/transactions';
import { openHawl, prefillZakat, saveCalculation, startHawl, suggestHawl } from '@/features/zakat/data/zakat';
import { calculateZakat } from '@/features/zakat/logic/zakat';
import { buildReminders } from '@/core/notifications/reminders';
import { transactions } from '../schema';
import { createTestDb } from '../testDb';
import type { AppDb } from '../types';

const TODAY = '2027-03-15';
let db: AppDb;
let bank: number;
let savings: number;
let travel: number;
let food: number;

const account = (name: string, type: 'cash' | 'bank' | 'savings', openingMinor: number, inBudget = true) =>
  saveAccount(db, { name, type, icon: 'cash', color: '#000000', openingMinor, openingDate: '2027-01-01', inBudget });
const spend = (amountMinor: number, categoryId: number, extra = {}) =>
  saveTransaction(db, { type: 'expense', amountMinor, date: TODAY, accountId: bank, categoryId, ...extra });
const balance = (id: number) => listAccounts(db, TODAY).find((a) => a.id === id)!.balance;
const worth = () => netWorthOn(loadNetWorth(db, 2), TODAY).total;
const category = (key: string) => listCategories(db).find((c) => c.builtIn === key)!.id;

beforeEach(() => {
  db = createTestDb();
  bank = account('Bank', 'bank', 1_000_000);
  savings = account('Savings', 'savings', 500_000, false);
  travel = category('catTravel');
  food = category('catGroceries');
});

describe('accounts and transactions', () => {
  test('balances follow income, expenses and transfers', () => {
    saveTransaction(db, { type: 'income', amountMinor: 50_000, date: TODAY, accountId: bank });
    spend(20_000, food);
    saveTransaction(db, { type: 'transfer', amountMinor: 100_000, date: TODAY, accountId: bank, toAccountId: savings });
    expect(balance(bank)).toBe(930_000);
    expect(balance(savings)).toBe(600_000);
    expect(worth()).toBe(1_530_000);
  });

  test('the database refuses broken transfers and zero amounts', () => {
    expect(() => saveTransaction(db, { type: 'transfer', amountMinor: 1, date: TODAY, accountId: bank, toAccountId: bank })).toThrow();
    expect(() => saveTransaction(db, { type: 'transfer', amountMinor: 1, date: TODAY, accountId: bank })).toThrow();
    expect(() => spend(0, food)).toThrow();
  });

  test('search is literal and filters combine', () => {
    spend(100, food, { note: '50% off' });
    spend(200, travel, { note: '500 off' });
    expect(listTransactions(db, { search: '50%' })).toHaveLength(1);
    expect(listTransactions(db, { categoryId: travel, from: TODAY, to: TODAY })).toHaveLength(1);
    expect(listTransactions(db, { search: 'voyage', searchCategoryIds: [travel] })).toHaveLength(1);
  });

  test('accounts and categories with history are protected', () => {
    spend(100, food);
    expect(() => deleteAccount(db, bank)).toThrow('errAccountInUse');
    expect(removeCategory(db, food)).toBe('archived');
    expect(removeCategory(db, travel)).toBe('deleted');
  });
});

describe('budgets', () => {
  test('a 200 MAD travel budget alerts once at 90%, then at 100% and over', () => {
    saveEnvelope(db, travel, 20_000, false, TODAY);
    spend(17_000, travel);
    expect(collectAlerts(db, TODAY, 1)).toEqual([]);
    spend(1_000, travel);
    expect(collectAlerts(db, TODAY, 1)).toMatchObject([{ categoryId: travel, threshold: 90, spent: 18_000, room: 20_000 }]);
    expect(collectAlerts(db, TODAY, 1)).toEqual([]);
    spend(2_000, travel);
    expect(collectAlerts(db, TODAY, 1)[0].threshold).toBe(100);
    spend(1, travel);
    expect(collectAlerts(db, TODAY, 1)[0].threshold).toBe(101);
    expect(collectAlerts(db, TODAY, 1)).toEqual([]);
  });

  test('raising the limit lets the alert fire again, and a new month starts fresh', () => {
    saveEnvelope(db, travel, 20_000, false, TODAY);
    spend(19_000, travel);
    expect(collectAlerts(db, TODAY, 1)).toHaveLength(1);
    saveEnvelope(db, travel, 40_000, false, TODAY);
    expect(collectAlerts(db, TODAY, 1)).toHaveLength(0);
    spend(18_000, travel);
    expect(collectAlerts(db, TODAY, 1)[0]).toMatchObject({ threshold: 90 });
    saveTransaction(db, { type: 'expense', amountMinor: 38_000, date: '2027-04-02', accountId: bank, categoryId: travel });
    expect(collectAlerts(db, '2027-04-02', 1)[0]).toMatchObject({ threshold: 90 });
  });

  test('left to assign ignores accounts outside the budget and follows moves', () => {
    expect(loadBudget(db, TODAY).leftToAssign).toBe(1_000_000);
    moveMoney(db, null, food, 300_000, TODAY);
    moveMoney(db, food, travel, 100_000, TODAY);
    spend(50_000, food);
    const b = loadBudget(db, TODAY);
    expect(b.leftToAssign).toBe(700_000);
    expect(b.envelopes.get(food)!.available).toBe(150_000);
    expect(() => moveMoney(db, food, null, 150_001, TODAY)).toThrow('errEnvelopeTooMuch');
  });

  test('changing the start day after budgeting began keeps past periods', () => {
    moveMoney(db, null, food, 1_000, TODAY);
    updateSettings(db, { monthStartDay: 25 });
    applyStartDay(db, TODAY);
    expect(ensurePeriod(db, TODAY)).toMatchObject({ start: '2027-03-01', end: '2027-03-31' });
    ensurePeriod(db, '2027-05-01');
    const all = listPeriods(db);
    expect(all.at(-1)!.start).toBe('2027-04-25');
    all.slice(1).forEach((p, i) => expect(p.start > all[i].end).toBe(true));
  });

  test('changing the start day before budgeting applies at once', () => {
    saveEnvelope(db, travel, 20_000, false, TODAY);
    updateSettings(db, { monthStartDay: 10 });
    applyStartDay(db, TODAY);
    const b = loadBudget(db, TODAY);
    expect(b.period).toMatchObject({ start: '2027-03-10', end: '2027-04-09' });
    expect(b.envelopes.get(travel)!.limit).toBe(20_000);
  });
});

describe('jars', () => {
  const jar = () => saveJar(db, { name: 'Omra', icon: 'mosque', color: '#000000', targetMinor: 2_000_000, deadline: null, reminderDay: 1 });

  test('jar money is never counted twice', () => {
    const before = worth();
    const id = jar();
    addJarEntry(db, { jarId: id, accountId: bank, type: 'deposit', amountMinor: 400_000, date: TODAY });
    expect(worth()).toBe(before);
    expect(loadBudget(db, TODAY).leftToAssign).toBe(600_000);
    const { input } = prefillZakat(db, TODAY, 2);
    expect(input).toMatchObject({ cash: 600_000, jars: 400_000, savings: 500_000 });
  });

  test('paying from a jar lowers the jar and not the envelope', () => {
    const id = jar();
    addJarEntry(db, { jarId: id, accountId: bank, type: 'deposit', amountMinor: 400_000, date: TODAY });
    const tx = spend(100_000, travel, { jarId: id });
    expect(listJars(db)[0].saved).toBe(300_000);
    expect(loadBudget(db, TODAY).envelopes.get(travel)!.spent).toBe(0);
    expect(totalOf(db, 'expense', TODAY, TODAY)).toBe(100_000);
    expect(() => deleteJar(db, id)).toThrow('errJarInUse');
    deleteTransaction(db, tx);
    expect(listJars(db)[0].saved).toBe(400_000);
  });

  test('cannot withdraw more than the jar holds, and closing releases the rest', () => {
    const id = jar();
    addJarEntry(db, { jarId: id, accountId: bank, type: 'deposit', amountMinor: 1_000, date: TODAY });
    expect(() => addJarEntry(db, { jarId: id, accountId: bank, type: 'withdrawal', amountMinor: 1_001, date: TODAY })).toThrow('errJarTooMuch');
    expect(() => spend(1_001, travel, { jarId: id })).toThrow('errJarTooMuch');
    expect(listTransactions(db)).toHaveLength(0);
    closeJar(db, id, TODAY);
    expect(listJars(db)).toHaveLength(0);
    expect(listAccounts(db, TODAY)[0].inJars).toBe(0);
  });
});

describe('assets and debts', () => {
  const goldInput = {
    kind: 'gold' as const, name: 'Bar', weightMg: 10_000, karat: 24, fineness: null, purpose: 'investment' as const, coinId: null,
    symbol: null, quantity: null, otherType: null, zakatable: true, purchaseMinor: 100_000, purchaseDate: TODAY, note: '',
  };

  test('buying gold is not spending, and selling returns the money', () => {
    const before = worth();
    const id = saveAsset(db, goldInput, bank);
    expect(worth()).toBe(before);
    expect(totalOf(db, 'expense', TODAY, TODAY)).toBe(0);
    addQuote(db, { kind: 'gold', assetKey: 'gold', price: '150', karat: 24, source: 'manual', quotedAt: new Date(2027, 2, 15, 9).getTime() });
    const [asset] = listAssets(db, TODAY, 2);
    expect(asset).toMatchObject({ id, minor: 150_000, gain: 50_000 });
    sellAsset(db, asset, 160_000, TODAY, bank);
    expect(listAssets(db, TODAY, 2)).toHaveLength(0);
    expect(balance(bank)).toBe(1_060_000);
    deleteAsset(db, asset);
    expect(balance(bank)).toBe(1_000_000);
  });

  test('lending and being repaid never change net worth', () => {
    const before = worth();
    const id = saveDebt(db, { direction: 'owed_to_me', person: 'Ali', amountMinor: 30_000, date: TODAY, dueDate: null, recoverable: true, remind: true, note: '' }, bank);
    expect(balance(bank)).toBe(970_000);
    expect(worth()).toBe(before);
    addDebtPayment(db, { debtId: id, amountMinor: 10_000, date: TODAY, accountId: bank });
    expect(listDebts(db)[0]).toMatchObject({ paid: 10_000, remaining: 20_000 });
    expect(worth()).toBe(before);
    expect(() => addDebtPayment(db, { debtId: id, amountMinor: 20_001, date: TODAY, accountId: null })).toThrow('errDebtTooMuch');
  });

  test('money I owe lowers net worth, and deleting the debt undoes it', () => {
    const before = worth();
    const id = saveDebt(db, { direction: 'i_owe', person: 'Sara', amountMinor: 30_000, date: TODAY, dueDate: '2027-03-01', recoverable: true, remind: true, note: '' }, null);
    expect(worth()).toBe(before - 30_000);
    expect(prefillZakat(db, TODAY, 2).input.debts).toBe(30_000);
    saveDebt(db, { direction: 'i_owe', person: 'Sara', amountMinor: 40_000, date: TODAY, dueDate: '2028-01-01', recoverable: true, remind: true, note: '' }, bank, id);
    expect(balance(bank)).toBe(1_040_000);
    expect(prefillZakat(db, TODAY, 2).input.debts).toBe(0);
    deleteDebt(db, id);
    expect(balance(bank)).toBe(1_000_000);
    expect(worth()).toBe(before);
  });
});

describe('subscriptions and repeating entries', () => {
  const rule = (extra = {}) => saveRule(db, {
    kind: 'subscription', name: 'Netflix', type: 'expense', amountMinor: 6_500, accountId: bank, categoryId: category('catSubscriptions'),
    frequency: 'monthly', every: 1, anchorDate: '2027-01-31', endDate: null, autoPost: true, remindDays: 2, note: '', ...extra,
  });

  test('missed charges are recorded once, on their real dates', () => {
    rule();
    expect(postDueRules(db, TODAY)).toBe(2);
    expect(postDueRules(db, TODAY)).toBe(0);
    expect(listTransactions(db).map((r) => r.date)).toEqual(['2027-02-28', '2027-01-31']);
    expect(listRules(db)[0].nextDate).toBe('2027-03-31');
  });

  test('editing does not repeat old charges, and pausing skips missed ones', () => {
    const id = rule();
    postDueRules(db, TODAY);
    const { nextDate: _n, active: _a, id: _i, ...input } = listRules(db)[0];
    saveRule(db, { ...input, amountMinor: 7_000 }, id);
    expect(postDueRules(db, TODAY)).toBe(0);
    setRuleActive(db, listRules(db)[0], false, TODAY);
    expect(postDueRules(db, '2027-05-10')).toBe(0);
    setRuleActive(db, listRules(db)[0], true, '2027-05-10');
    expect(listRules(db)[0].nextDate).toBe('2027-05-31');
  });

  test('manual ones wait for confirmation', () => {
    const id = rule({ autoPost: false, anchorDate: '2027-03-01' });
    expect(postDueRules(db, TODAY)).toBe(0);
    expect(rulesToConfirm(db, TODAY)).toHaveLength(1);
    resolveNext(db, id, 'skip');
    expect(rulesToConfirm(db, TODAY)).toHaveLength(0);
    expect(listTransactions(db)).toHaveLength(0);
  });

  test('reminders come before the charge and never in the past', () => {
    rule({ anchorDate: '2027-03-20' });
    const reminders = buildReminders({ jars: [], debts: [], rules: listRules(db) }, TODAY);
    expect(reminders[0]).toMatchObject({ kind: 'charge', date: '2027-03-18', due: '2027-03-20' });
    expect(reminders.every((r) => r.date >= TODAY)).toBe(true);
  });
});

describe('zakat', () => {
  beforeEach(() => {
    addQuote(db, { kind: 'gold', assetKey: 'gold', price: '100', karat: 24, source: 'manual', quotedAt: 1 });
  });

  test('suggests a hawl at nisab and marks early results as estimates', () => {
    expect(suggestHawl(db, TODAY, 2)).toBe('start');
    startHawl(db, TODAY, 'detected', { zakatYear: 'lunar', hijriOffset: 0 });
    expect(suggestHawl(db, TODAY, 2)).toBeNull();
    const { input } = prefillZakat(db, TODAY, 2);
    const result = calculateZakat(input);
    expect(result).toMatchObject({ net: 1_500_000, nisab: 850_000, due: 37_500 });
    const snapshot = { input, result, goldQuotedAt: 1, silverQuotedAt: null, currency: 'MAD' };
    saveCalculation(db, snapshot, TODAY);
    saveCalculation(db, snapshot, openHawl(db)!.dueOn);
    const rows = db.query.zakatCalculations.findMany().sync();
    expect(rows.map((r) => r.isEstimate)).toEqual([true, false]);
  });

  test('reports wealth falling below nisab without resetting the hawl', () => {
    startHawl(db, TODAY, 'manual', { zakatYear: 'lunar', hijriOffset: 0 });
    spend(900_000, food);
    expect(suggestHawl(db, TODAY, 2)).toBe('below');
    expect(openHawl(db)).toBeDefined();
  });
});

test('built-in data exists once and foreign keys are enforced', () => {
  expect(listCategories(db).length).toBe(16);
  expect(() => db.insert(transactions).values({ type: 'income', amountMinor: 1, date: TODAY, accountId: 999 }).run()).toThrow();
  expect(db.select().from(transactions).where(eq(transactions.id, 1)).get()).toBeUndefined();
});
