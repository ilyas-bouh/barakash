import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import type * as schema from './schema';

/** Either the device database or the in-memory one used by tests. Both run synchronously. */
export type AppDb = BaseSQLiteDatabase<'sync', any, typeof schema>;

/** A rule the user can fix. The code is translated for display. */
export class RuleError extends Error {
  constructor(public readonly code: RuleCode) {
    super(code);
  }
}

export type RuleCode =
  | 'errJarTooMuch'
  | 'errEnvelopeTooMuch'
  | 'errDebtTooMuch'
  | 'errAccountInUse'
  | 'errDebtBelowPaid'
  | 'errJarInUse';
