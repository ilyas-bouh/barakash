import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import * as schema from './schema';
import { seedDatabase } from './seed';
import type { AppDb } from './types';

/** In-memory database built from the same migrations as the app. For tests only. */
export const createTestDb = (): AppDb => {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: './drizzle' });
  seedDatabase(db as unknown as AppDb);
  return db as unknown as AppDb;
};
