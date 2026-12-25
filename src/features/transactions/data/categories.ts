import { eq, or, sql } from 'drizzle-orm';
import { categories, envelopeMoves, recurringRules, transactions, type Category } from '@/core/db/schema';
import type { AppDb } from '@/core/db/types';

export const listCategories = (db: AppDb, includeArchived = false): Category[] =>
  db.select().from(categories)
    .where(includeArchived ? undefined : eq(categories.archived, false))
    .orderBy(categories.kind, categories.sortOrder, categories.id).all();

export type CategoryInput = Pick<Category, 'kind' | 'name' | 'icon' | 'color' | 'builtIn'>;

export const saveCategory = (db: AppDb, input: CategoryInput, id?: number): number => {
  if (id !== undefined) {
    db.update(categories).set(input).where(eq(categories.id, id)).run();
    return id;
  }
  const last = db.select({ max: sql<number>`coalesce(max(${categories.sortOrder}), 0)` })
    .from(categories).where(eq(categories.kind, input.kind)).get()!.max;
  return db.insert(categories).values({ ...input, sortOrder: last + 1 }).returning({ id: categories.id }).get().id;
};

/** Deletes an unused category, or archives one that has history. */
export const removeCategory = (db: AppDb, id: number): 'deleted' | 'archived' => {
  const used =
    db.select({ id: transactions.id }).from(transactions).where(eq(transactions.categoryId, id)).get() ??
    db.select({ id: recurringRules.id }).from(recurringRules).where(eq(recurringRules.categoryId, id)).get() ??
    db.select({ id: envelopeMoves.id }).from(envelopeMoves)
      .where(or(eq(envelopeMoves.fromCategoryId, id), eq(envelopeMoves.toCategoryId, id))).get();
  if (used) {
    db.update(categories).set({ archived: true }).where(eq(categories.id, id)).run();
    return 'archived';
  }
  db.delete(categories).where(eq(categories.id, id)).run();
  return 'deleted';
};
