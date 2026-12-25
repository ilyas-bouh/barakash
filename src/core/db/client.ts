import { drizzle } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { openDatabaseAsync } from 'expo-sqlite';
import migrations from '@drizzle/migrations';
import * as schema from './schema';
import { seedDatabase } from './seed';
import type { AppDb } from './types';

/** Set by `prepareDatabase`. Screens are only shown after that. */
export let db: AppDb;

/** Opens the database and applies migrations. Returns true on the very first run. */
export const prepareDatabase = async (): Promise<boolean> => {
  const sqlite = await openDatabaseAsync('barakash.db');
  sqlite.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const expoDb = drizzle(sqlite, { schema });
  await migrate(expoDb, migrations);
  db = expoDb;
  return seedDatabase(db);
};
