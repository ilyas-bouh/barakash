import type { AppDb } from '@/core/db/types';
import type { Category } from '@/core/db/schema';
import type { ISODate } from '@/core/dates/dates';
import type { StringKey, Translate } from '@/core/i18n/translate';
import { minorToPlain, type AppLanguage, type Currency } from '@/core/money/money';
import { listAccounts } from '@/features/accounts/data/accounts';
import { listAssets } from '@/features/assets/data/assets';
import { listDebts } from '@/features/debts/data/debts';
import { listJars } from '@/features/jars/data/jars';
import { listTransactions, type TransactionFilter, type TransactionRow } from '@/features/transactions/data/transactions';
import { toCsv } from '../logic/csv';
import { reportHtml } from '../logic/report';
import { buildXlsx, type Cell } from '../logic/xlsx';

export type ExportFormat = 'csv' | 'xlsx' | 'pdf' | 'json';

export interface ExportContext {
  t: Translate;
  language: AppLanguage;
  currency: Currency;
  today: ISODate;
  money: (minor: number) => string;
  date: (date: ISODate) => string;
  categoryName: (c: Pick<Category, 'name' | 'builtIn'>) => string;
}

const TYPE: Record<TransactionRow['type'], StringKey> = {
  income: 'income', expense: 'expense', transfer: 'transfer', asset_buy: 'assetBought', asset_sell: 'assetSold', debt_out: 'debtMoneyOut', debt_in: 'debtMoneyIn',
};
const OUT = new Set<TransactionRow['type']>(['expense', 'asset_buy', 'debt_out']);

const collect = (db: AppDb, filter: TransactionFilter, c: ExportContext) => {
  const rows = listTransactions(db, filter, 1_000_000);
  const sum = (type: 'income' | 'expense') => rows.reduce((s, r) => (r.type === type ? s + r.amountMinor : s), 0);
  const byCategory = new Map<string, number>();
  const nameOf = (r: TransactionRow) => (r.categoryName ? c.categoryName({ name: r.categoryName, builtIn: r.categoryBuiltIn }) : '');
  for (const r of rows) {
    if (r.type !== 'expense') continue;
    const name = nameOf(r) || c.t('uncategorized');
    byCategory.set(name, (byCategory.get(name) ?? 0) + r.amountMinor);
  }
  return {
    rows, nameOf, income: sum('income'), expense: sum('expense'),
    byCategory: [...byCategory].sort((a, b) => b[1] - a[1]),
    accounts: listAccounts(db, c.today), jars: listJars(db), debts: listDebts(db).filter((d) => d.remaining > 0),
    assets: listAssets(db, c.today, c.currency.exponent),
  };
};

export interface ExportFile {
  count: number;
  /** Text, bytes, or HTML that still has to be printed to PDF. */
  content: { kind: 'text'; text: string } | { kind: 'bytes'; bytes: Uint8Array } | { kind: 'html'; html: string };
}

export const buildExport = (db: AppDb, format: ExportFormat, filter: TransactionFilter, c: ExportContext): ExportFile => {
  const { t } = c;
  const data = collect(db, filter, c);
  const plain = (minor: number) => minorToPlain(minor, c.currency.exponent);
  const signed = (r: TransactionRow) => (OUT.has(r.type) ? -r.amountMinor : r.amountMinor);
  const headers = [t('date'), t('type'), t('category'), t('account'), t('toAccount'), t('jar'), t('note'), t('currency'), t('amount')];
  const fields = (r: TransactionRow) => [r.date, t(TYPE[r.type]), data.nameOf(r), r.accountName, r.toAccountName ?? '', r.jarName ?? '', r.note, c.currency.code];
  const count = data.rows.length;

  if (format === 'csv') return { count, content: { kind: 'text', text: toCsv([headers, ...data.rows.map((r) => [...fields(r), plain(signed(r))])]) } };

  if (format === 'json') {
    const json = {
      app: 'barakash', kind: 'export', exportedOn: c.today, currency: c.currency.code, from: filter.from ?? null, to: filter.to ?? null,
      transactions: data.rows.map((r) => ({
        id: r.id, date: r.date, type: r.type, amount: plain(r.amountMinor), account: r.accountName, toAccount: r.toAccountName,
        category: data.nameOf(r) || null, jar: r.jarName, note: r.note,
      })),
      accounts: data.accounts.map((a) => ({ name: a.name, type: a.type, balance: plain(a.balance) })),
      jars: data.jars.map((j) => ({ name: j.name, saved: plain(j.saved), target: plain(j.targetMinor), deadline: j.deadline })),
      assets: data.assets.map((a) => ({ name: a.name, kind: a.kind, weightMg: a.weightMg, karat: a.karat, fineness: a.fineness, coin: a.coinId, quantity: a.quantity, value: a.source === 'unknown' ? null : plain(a.minor) })),
      debts: data.debts.map((d) => ({ person: d.person, direction: d.direction, remaining: plain(d.remaining), dueDate: d.dueDate })),
    };
    return { count, content: { kind: 'text', text: JSON.stringify(json, null, 2) } };
  }

  if (format === 'xlsx') {
    const n = (minor: number): Cell => ({ number: plain(minor) });
    const amount = `${t('amount')} (${c.currency.code})`;
    const bytes = buildXlsx([
      { name: t('transactions'), widths: [12, 14, 20, 20, 20, 16, 34, 10, 16], rows: [headers, ...data.rows.map((r) => [...fields(r), n(signed(r))])] },
      { name: t('spendingByCategory'), widths: [28, 16], rows: [[t('category'), amount], ...data.byCategory.map(([name, total]) => [name, n(total)])] },
      { name: t('accounts'), widths: [28, 14, 16], rows: [[t('name'), t('type'), amount], ...data.accounts.map((a) => [a.name, t(a.type), n(a.balance)])] },
      { name: t('jars'), widths: [28, 16, 16, 14], rows: [[t('name'), t('saved'), t('target'), t('deadline')], ...data.jars.map((j) => [j.name, n(j.saved), n(j.targetMinor), j.deadline ?? ''])] },
      { name: t('assets'), widths: [28, 14, 16], rows: [[t('name'), t('type'), amount], ...data.assets.map((a) => [a.name, t(a.kind === 'other' ? 'otherAsset' : a.kind), a.source === 'unknown' ? '' : n(a.minor)])] },
      { name: t('debts'), widths: [28, 18, 16, 14], rows: [[t('name'), t('type'), amount, t('dueDate')], ...data.debts.map((d) => [d.person, t(d.direction === 'i_owe' ? 'iOwe' : 'owedToMe'), n(d.remaining), d.dueDate ?? ''])] },
    ], c.language === 'ar', c.currency.exponent > 0);
    return { count, content: { kind: 'bytes', bytes } };
  }

  const range = filter.from || filter.to ? `${filter.from ? c.date(filter.from) : '\u2026'} \u2013 ${c.date(filter.to ?? c.today)}` : t('rangeAll');
  const html = reportHtml({
    title: t('reportTitle'), subtitle: range,
    figures: [
      { label: t('income'), value: c.money(data.income) }, { label: t('expenses'), value: c.money(data.expense) },
      { label: t('saved'), value: c.money(data.income - data.expense) },
    ],
    tables: [
      { title: t('spendingByCategory'), headers: [t('category'), t('amount')], numericFrom: 1, rows: data.byCategory.map(([name, total]) => [name, c.money(total)]) },
      { title: t('accounts'), headers: [t('name'), t('type'), t('balance')], numericFrom: 2, rows: data.accounts.map((a) => [a.name, t(a.type), c.money(a.balance)]) },
      { title: t('jars'), headers: [t('name'), t('saved'), t('target')], numericFrom: 1, rows: data.jars.map((j) => [j.name, c.money(j.saved), c.money(j.targetMinor)]) },
      { title: t('assets'), headers: [t('name'), t('currentValue')], numericFrom: 1, rows: data.assets.map((a) => [a.name, a.source === 'unknown' ? t('noPrice') : c.money(a.minor)]) },
      { title: t('debts'), headers: [t('name'), t('type'), t('remaining')], numericFrom: 2, rows: data.debts.map((d) => [d.person, t(d.direction === 'i_owe' ? 'iOwe' : 'owedToMe'), c.money(d.remaining)]) },
      { title: t('transactions'), headers: [t('date'), t('category'), t('account'), t('note'), t('amount')], numericFrom: 4, rows: data.rows.map((r) => [c.date(r.date), data.nameOf(r) || t(TYPE[r.type]), r.toAccountName ? `${r.accountName} \u2192 ${r.toAccountName}` : r.accountName, r.note, c.money(signed(r))]) },
    ],
    footer: t('reportFooter', { date: c.date(c.today) }),
  }, c.language);
  return { count, content: { kind: 'html', html } };
};
