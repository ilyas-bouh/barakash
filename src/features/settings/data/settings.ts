import { eq } from 'drizzle-orm';
import { settings, type Settings } from '@/core/db/schema';
import type { AppDb } from '@/core/db/types';

export const getSettings = (db: AppDb): Settings => db.select().from(settings).where(eq(settings.id, 1)).get()!;

export const updateSettings = (db: AppDb, patch: Partial<Omit<Settings, 'id'>>) => {
  db.update(settings).set(patch).where(eq(settings.id, 1)).run();
};
