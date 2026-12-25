import type { ISODate } from '@/core/dates/dates';

export interface EnvelopeSetting {
  categoryId: number;
  /** Start date of the first period this setting applies to. */
  effectiveFrom: ISODate;
  limitMinor: number | null;
  rollover: boolean;
}

export interface EnvelopeMove {
  periodId: number;
  /** null means "left to assign". */
  fromCategoryId: number | null;
  toCategoryId: number | null;
  amountMinor: number;
}

export interface BudgetPeriod {
  id: number;
  start: ISODate;
  end: ISODate;
}

export interface EnvelopeState {
  categoryId: number;
  periodId: number;
  spent: number;
  /** Monthly limit as set by the user. */
  baseLimit: number | null;
  /** Limit after rollover and moves between envelopes. This is what alerts use. */
  limit: number | null;
  limitCarry: number;
  /** Money ledger. */
  carriedIn: number;
  assigned: number;
  moved: number;
  available: number;
  /** True once money was ever put in this envelope. */
  funded: boolean;
  rollover: boolean;
}

export interface BudgetInput {
  periods: BudgetPeriod[];
  categoryIds: number[];
  settings: EnvelopeSetting[];
  moves: EnvelopeMove[];
  /** Spending per `${categoryId}:${periodId}`. */
  spent: Map<string, number>;
}

export const spentKey = (categoryId: number, periodId: number) => `${categoryId}:${periodId}`;

/** The setting in force for a period: the latest one that started on or before it. */
export const settingFor = (settings: EnvelopeSetting[], periodStart: ISODate) => {
  let current: EnvelopeSetting | undefined;
  for (const s of settings) {
    if (s.effectiveFrom <= periodStart && (!current || s.effectiveFrom > current.effectiveFrom)) {
      current = s;
    }
  }
  return current;
};

/** Walks every period in order and returns each envelope's state, keyed by period then category. */
export const computeEnvelopes = (input: BudgetInput): Map<number, Map<number, EnvelopeState>> => {
  const periods = [...input.periods].sort((a, b) => (a.start < b.start ? -1 : 1));
  const result = new Map<number, Map<number, EnvelopeState>>(periods.map((p) => [p.id, new Map()]));

  const assigned = new Map<string, number>();
  const moved = new Map<string, number>();
  const bump = (map: Map<string, number>, key: string, by: number) =>
    map.set(key, (map.get(key) ?? 0) + by);
  for (const m of input.moves) {
    const betweenEnvelopes = m.fromCategoryId !== null && m.toCategoryId !== null;
    const target = betweenEnvelopes ? moved : assigned;
    if (m.toCategoryId !== null) bump(target, spentKey(m.toCategoryId, m.periodId), m.amountMinor);
    if (m.fromCategoryId !== null) {
      bump(target, spentKey(m.fromCategoryId, m.periodId), -m.amountMinor);
    }
  }

  for (const categoryId of input.categoryIds) {
    const settings = input.settings.filter((s) => s.categoryId === categoryId);
    let previous: EnvelopeState | undefined;
    for (const period of periods) {
      const key = spentKey(categoryId, period.id);
      const setting = settingFor(settings, period.start);
      const rollover = setting?.rollover ?? false;
      const baseLimit = setting?.limitMinor ?? null;
      const inMoves = assigned.get(key) ?? 0;
      const between = moved.get(key) ?? 0;
      const spent = input.spent.get(key) ?? 0;
      const funded = (previous?.funded ?? false) || inMoves !== 0 || between !== 0;
      const carriedIn: number = rollover && previous?.funded ? previous.available : 0;
      const limitCarry: number =
        rollover && previous && previous.limit !== null && baseLimit !== null
          ? previous.limit - previous.spent
          : 0;
      const state: EnvelopeState = {
        categoryId,
        periodId: period.id,
        spent,
        baseLimit,
        limitCarry,
        limit: baseLimit === null ? null : baseLimit + limitCarry + between,
        carriedIn,
        assigned: inMoves,
        moved: between,
        available: funded ? carriedIn + inMoves + between - spent : 0,
        funded,
        rollover,
      };
      result.get(period.id)!.set(categoryId, state);
      previous = state;
    }
  }
  return result;
};

/**
 * Money in budget accounts that has no job yet. Overspent envelopes count as empty: that money
 * has already left the accounts.
 * Always true: leftToAssign + positive envelopes + jars = cash in budget accounts.
 */
export const leftToAssign = (
  budgetCash: number,
  jarMoney: number,
  envelopes: Iterable<EnvelopeState>,
): number => {
  let held = 0;
  for (const e of envelopes) held += Math.max(e.available, 0);
  return budgetCash - jarMoney - held;
};

/** What alerts and progress bars measure against: the limit, or the funded amount without one. */
export const spendingRoom = (e: EnvelopeState): number | null => {
  if (e.limit !== null) return e.limit;
  return e.funded ? e.carriedIn + e.assigned + e.moved : null;
};

export type EnvelopeStatus = 'none' | 'ok' | 'near' | 'reached' | 'over';

export const envelopeStatus = (e: EnvelopeState, nearPercent = 90): EnvelopeStatus => {
  const room = spendingRoom(e);
  if (room === null) return 'none';
  if (e.spent > room) return 'over';
  if (e.spent === 0) return 'ok';
  if (e.spent === room) return 'reached';
  return BigInt(e.spent) * 100n >= BigInt(room) * BigInt(nearPercent) ? 'near' : 'ok';
};

/**
 * Total limit and spending of the envelopes that have a limit, over one or more periods in order.
 * Room carried from one of these periods to the next is counted once.
 */
export const plannedIn = (periods: Map<number, EnvelopeState>[]): { limit: number; spent: number } => {
  let limit = 0;
  let spent = 0;
  periods.forEach((envelopes, i) => {
    for (const e of envelopes.values()) {
      const room = spendingRoom(e);
      if (room === null) continue;
      const carried = i === 0 ? 0 : e.limit !== null ? e.limitCarry : e.carriedIn;
      limit += i === 0 ? Math.max(room, 0) : room - carried;
      spent += e.spent;
    }
  });
  return { limit: Math.max(limit, 0), spent };
};
