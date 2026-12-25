import { sql } from 'drizzle-orm';
import { check, index, integer, primaryKey, sqliteTable, text, unique, type AnySQLiteColumn } from 'drizzle-orm/sqlite-core';

const id = () => integer('id').primaryKey({ autoIncrement: true });
const createdAt = () => integer('created_at').notNull().default(sql`(unixepoch() * 1000)`);
const flag = (name: string) => integer(name, { mode: 'boolean' });

/** One row, id 1. */
export const settings = sqliteTable('settings', {
  id: integer('id').primaryKey(),
  currency: text('currency').notNull().default('MAD'),
  monthStartDay: integer('month_start_day').notNull().default(1),
  language: text('language', { enum: ['en', 'fr', 'ar'] }).notNull().default('en'),
  theme: text('theme', { enum: ['system', 'light', 'dark'] }).notNull().default('system'),
  /** Percentages, comma separated. "Over the limit" is always on when alerts are. */
  alertThresholds: text('alert_thresholds').notNull().default('90,100'),
  alertsEnabled: flag('alerts_enabled').notNull().default(true),
  fingerprintLock: flag('fingerprint_lock').notNull().default(false),
  pinLock: flag('pin_lock').notNull().default(false),
  autoLockSeconds: integer('auto_lock_seconds').notNull().default(30),
  hapticsEnabled: flag('haptics_enabled').notNull().default(true),
  onboarded: flag('onboarded').notNull().default(false),
  lastAccountId: integer('last_account_id'),
  hijriOffset: integer('hijri_offset').notNull().default(0),
  zakatNisab: text('zakat_nisab', { enum: ['gold', 'silver'] }).notNull().default('gold'),
  zakatYear: text('zakat_year', { enum: ['lunar', 'solar'] }).notNull().default('lunar'),
  zakatJewelry: flag('zakat_jewelry').notNull().default(false),
  zakatDebts: flag('zakat_debts').notNull().default(true),
  zakatJars: flag('zakat_jars').notNull().default(true),
});

export const accounts = sqliteTable('accounts', {
  id: id(),
  name: text('name').notNull(),
  type: text('type', { enum: ['cash', 'bank', 'savings'] }).notNull(),
  icon: text('icon').notNull(),
  color: text('color').notNull(),
  openingMinor: integer('opening_minor').notNull().default(0),
  openingDate: text('opening_date').notNull(),
  inBudget: flag('in_budget').notNull().default(true),
  archived: flag('archived').notNull().default(false),
  createdAt: createdAt(),
});

export const categories = sqliteTable('categories', {
  id: id(),
  kind: text('kind', { enum: ['expense', 'income'] }).notNull(),
  name: text('name').notNull(),
  /** Set on built-in categories so their name follows the app language until renamed. */
  builtIn: text('built_in'),
  icon: text('icon').notNull(),
  color: text('color').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  archived: flag('archived').notNull().default(false),
});

export const jars = sqliteTable(
  'jars',
  {
    id: id(),
    name: text('name').notNull(),
    icon: text('icon').notNull(),
    color: text('color').notNull(),
    targetMinor: integer('target_minor').notNull(),
    deadline: text('deadline'),
    /** Day of the month for the saving reminder, or null for none. */
    reminderDay: integer('reminder_day'),
    archived: flag('archived').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [check('jar_target_positive', sql`${t.targetMinor} > 0`)],
);

/** Gold, silver, crypto and anything else of value. Unused columns stay null. */
export const assets = sqliteTable(
  'assets',
  {
    id: id(),
    kind: text('kind', { enum: ['gold', 'silver', 'crypto', 'other'] }).notNull(),
    name: text('name').notNull(),
    weightMg: integer('weight_mg'),
    karat: integer('karat'),
    /** Silver purity in parts per 10,000. */
    fineness: integer('fineness'),
    purpose: text('purpose', { enum: ['investment', 'jewelry'] }).notNull().default('investment'),
    coinId: text('coin_id'),
    symbol: text('symbol'),
    quantity: text('quantity'),
    otherType: text('other_type', { enum: ['property', 'vehicle', 'stocks', 'business', 'other'] }),
    zakatable: flag('zakatable').notNull().default(true),
    purchaseMinor: integer('purchase_minor'),
    purchaseDate: text('purchase_date').notNull(),
    disposedDate: text('disposed_date'),
    disposedMinor: integer('disposed_minor'),
    note: text('note').notNull().default(''),
    createdAt: createdAt(),
  },
  (t) => [
    check('asset_metal_weight', sql`${t.kind} not in ('gold','silver') or ${t.weightMg} > 0`),
    check('asset_gold_karat', sql`${t.kind} <> 'gold' or ${t.karat} in (24,22,21,18,14)`),
    check('asset_silver_fineness', sql`${t.kind} <> 'silver' or ${t.fineness} between 1 and 10000`),
    check('asset_crypto_coin', sql`${t.kind} <> 'crypto' or (${t.coinId} is not null and ${t.quantity} is not null)`),
  ],
);

export const debts = sqliteTable(
  'debts',
  {
    id: id(),
    direction: text('direction', { enum: ['owed_to_me', 'i_owe'] }).notNull(),
    person: text('person').notNull(),
    amountMinor: integer('amount_minor').notNull(),
    date: text('date').notNull(),
    dueDate: text('due_date'),
    /** Owed to me: do I expect to get it back? Used by zakat. */
    recoverable: flag('recoverable').notNull().default(true),
    remind: flag('remind').notNull().default(true),
    note: text('note').notNull().default(''),
    createdAt: createdAt(),
  },
  (t) => [check('debt_positive', sql`${t.amountMinor} > 0`)],
);

/** Bills, salary and subscriptions that repeat. */
export const recurringRules = sqliteTable(
  'recurring_rules',
  {
    id: id(),
    kind: text('kind', { enum: ['standard', 'subscription'] }).notNull().default('standard'),
    name: text('name').notNull(),
    type: text('type', { enum: ['income', 'expense'] }).notNull(),
    amountMinor: integer('amount_minor').notNull(),
    accountId: integer('account_id').notNull().references(() => accounts.id),
    categoryId: integer('category_id').references(() => categories.id),
    frequency: text('frequency', { enum: ['weekly', 'monthly', 'yearly'] }).notNull(),
    every: integer('every').notNull().default(1),
    anchorDate: text('anchor_date').notNull(),
    /** Next date not yet recorded. Null once the rule has ended. */
    nextDate: text('next_date'),
    endDate: text('end_date'),
    /** Off: the app waits for a tap before recording it. */
    autoPost: flag('auto_post').notNull().default(true),
    /** Days before the charge to send a reminder, or null for none. */
    remindDays: integer('remind_days'),
    active: flag('active').notNull().default(true),
    note: text('note').notNull().default(''),
  },
  (t) => [check('rule_positive', sql`${t.amountMinor} > 0`), check('rule_every', sql`${t.every} between 1 and 99`)],
);

export const TRANSACTION_TYPES = [
  'income', 'expense', 'transfer', 'asset_buy', 'asset_sell', 'debt_out', 'debt_in',
] as const;

export const transactions = sqliteTable(
  'transactions',
  {
    id: id(),
    type: text('type', { enum: TRANSACTION_TYPES }).notNull(),
    /** Always positive. The type gives the direction. */
    amountMinor: integer('amount_minor').notNull(),
    date: text('date').notNull(),
    accountId: integer('account_id').notNull().references(() => accounts.id),
    toAccountId: integer('to_account_id').references(() => accounts.id),
    categoryId: integer('category_id').references(() => categories.id),
    /** Expense paid from a jar: it lowers the jar, not the envelope. */
    jarId: integer('jar_id').references(() => jars.id),
    assetId: integer('asset_id').references(() => assets.id, { onDelete: 'cascade' }),
    debtId: integer('debt_id').references(() => debts.id, { onDelete: 'cascade' }),
    ruleId: integer('rule_id').references(() => recurringRules.id, { onDelete: 'set null' }),
    occurrenceDate: text('occurrence_date'),
    note: text('note').notNull().default(''),
    createdAt: createdAt(),
  },
  (t) => [
    check('transaction_positive', sql`${t.amountMinor} > 0`),
    check('transaction_transfer', sql`(${t.type} = 'transfer') = (${t.toAccountId} is not null)`),
    check('transaction_two_accounts', sql`${t.toAccountId} is null or ${t.toAccountId} <> ${t.accountId}`),
    unique('transaction_occurrence').on(t.ruleId, t.occurrenceDate),
    index('transaction_date').on(t.date),
    index('transaction_category').on(t.categoryId, t.date),
    index('transaction_account').on(t.accountId, t.date),
  ],
);

export const jarEntries = sqliteTable(
  'jar_entries',
  {
    id: id(),
    jarId: integer('jar_id').notNull().references(() => jars.id, { onDelete: 'cascade' }),
    /** The account that holds this money. */
    accountId: integer('account_id').notNull().references(() => accounts.id),
    type: text('type', { enum: ['deposit', 'withdrawal'] }).notNull(),
    amountMinor: integer('amount_minor').notNull(),
    date: text('date').notNull(),
    note: text('note').notNull().default(''),
    transactionId: integer('transaction_id').references(() => transactions.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [check('jar_entry_positive', sql`${t.amountMinor} > 0`), index('jar_entry_jar').on(t.jarId, t.date)],
);

export const debtPayments = sqliteTable(
  'debt_payments',
  {
    id: id(),
    debtId: integer('debt_id').notNull().references(() => debts.id, { onDelete: 'cascade' }),
    amountMinor: integer('amount_minor').notNull(),
    date: text('date').notNull(),
    note: text('note').notNull().default(''),
    transactionId: integer('transaction_id').references(() => transactions.id, { onDelete: 'cascade' }),
  },
  (t) => [check('debt_payment_positive', sql`${t.amountMinor} > 0`), index('debt_payment_debt').on(t.debtId)],
);

export const budgetPeriods = sqliteTable('budget_periods', {
  id: id(),
  start: text('start_date').notNull().unique(),
  end: text('end_date').notNull(),
});

export const envelopeSettings = sqliteTable(
  'envelope_settings',
  {
    categoryId: integer('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
    effectiveFrom: text('effective_from').notNull(),
    limitMinor: integer('limit_minor'),
    rollover: flag('rollover').notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.categoryId, t.effectiveFrom] })],
);

/** Assigning income and moving money are the same ledger. An empty side is "left to assign". */
export const envelopeMoves = sqliteTable(
  'envelope_moves',
  {
    id: id(),
    periodId: integer('period_id').notNull().references(() => budgetPeriods.id),
    fromCategoryId: integer('from_category_id').references((): AnySQLiteColumn => categories.id, { onDelete: 'cascade' }),
    toCategoryId: integer('to_category_id').references((): AnySQLiteColumn => categories.id, { onDelete: 'cascade' }),
    amountMinor: integer('amount_minor').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check('move_positive', sql`${t.amountMinor} > 0`),
    check('move_sides', sql`${t.fromCategoryId} is not ${t.toCategoryId}`),
    index('move_period').on(t.periodId),
  ],
);

export const budgetAlerts = sqliteTable(
  'budget_alerts',
  {
    id: id(),
    categoryId: integer('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
    periodId: integer('period_id').notNull().references(() => budgetPeriods.id),
    threshold: integer('threshold').notNull(),
    sentAt: integer('sent_at').notNull(),
  },
  (t) => [unique('alert_once').on(t.categoryId, t.periodId, t.threshold)],
);

export const priceQuotes = sqliteTable(
  'price_quotes',
  {
    id: id(),
    kind: text('kind', { enum: ['gold', 'silver', 'crypto', 'other'] }).notNull(),
    /** 'gold', 'silver', a coin id, or the id of an "other" asset. */
    assetKey: text('asset_key').notNull(),
    /** Major units per gram, per coin, or for the whole asset. */
    price: text('price').notNull(),
    karat: integer('karat'),
    source: text('source', { enum: ['manual', 'online'] }).notNull(),
    quotedAt: integer('quoted_at').notNull(),
  },
  (t) => [index('quote_lookup').on(t.kind, t.assetKey, t.quotedAt)],
);

export const hawlCycles = sqliteTable('hawl_cycles', {
  id: id(),
  startedOn: text('started_on').notNull(),
  startSource: text('start_source', { enum: ['detected', 'manual'] }).notNull(),
  yearType: text('year_type', { enum: ['lunar', 'solar'] }).notNull(),
  dueOn: text('due_on').notNull(),
  status: text('status', { enum: ['open', 'completed', 'broken'] }).notNull().default('open'),
});

export const zakatCalculations = sqliteTable('zakat_calculations', {
  id: id(),
  hawlId: integer('hawl_id').references(() => hawlCycles.id),
  calculatedOn: text('calculated_on').notNull(),
  isEstimate: flag('is_estimate').notNull(),
  nisabMinor: integer('nisab_minor').notNull(),
  netMinor: integer('net_minor').notNull(),
  dueMinor: integer('due_minor').notNull(),
  /** JSON copy of the inputs, prices, options and every line. */
  snapshot: text('snapshot').notNull(),
  engineVersion: integer('engine_version').notNull(),
  createdAt: createdAt(),
});

export const zakatPayments = sqliteTable(
  'zakat_payments',
  {
    id: id(),
    calculationId: integer('calculation_id').notNull().references(() => zakatCalculations.id, { onDelete: 'cascade' }),
    amountMinor: integer('amount_minor').notNull(),
    date: text('date').notNull(),
    note: text('note').notNull().default(''),
    transactionId: integer('transaction_id').references(() => transactions.id, { onDelete: 'set null' }),
  },
  (t) => [check('zakat_payment_positive', sql`${t.amountMinor} > 0`)],
);

export type Settings = typeof settings.$inferSelect;
export type Account = typeof accounts.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type RecurringRule = typeof recurringRules.$inferSelect;
export type Jar = typeof jars.$inferSelect;
export type JarEntry = typeof jarEntries.$inferSelect;
export type Asset = typeof assets.$inferSelect;
export type Debt = typeof debts.$inferSelect;
export type DebtPayment = typeof debtPayments.$inferSelect;
export type BudgetPeriodRow = typeof budgetPeriods.$inferSelect;
export type PriceQuote = typeof priceQuotes.$inferSelect;
export type HawlCycle = typeof hawlCycles.$inferSelect;
export type ZakatCalculation = typeof zakatCalculations.$inferSelect;
export type ZakatPayment = typeof zakatPayments.$inferSelect;
