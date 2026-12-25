import { decideAlert, OVER, parseThresholds } from '../logic/alerts';
import {
  computeEnvelopes,
  envelopeStatus,
  leftToAssign,
  plannedIn,
  type BudgetInput,
  type EnvelopeState,
} from '../logic/budget';

const TRAVEL = 1;
const FOOD = 2;
const periods = [
  { id: 1, start: '2027-01-01', end: '2027-01-31' },
  { id: 2, start: '2027-02-01', end: '2027-02-28' },
  { id: 3, start: '2027-03-01', end: '2027-03-31' },
];
const setting = (categoryId: number, limitMinor: number | null, rollover: boolean, from = '2027-01-01') => ({
  categoryId,
  limitMinor,
  rollover,
  effectiveFrom: from,
});
const run = (input: Partial<BudgetInput>) =>
  computeEnvelopes({ periods, categoryIds: [TRAVEL, FOOD], settings: [], moves: [], spent: new Map(), ...input });
const assign = (periodId: number, to: number, amountMinor: number) => ({
  periodId,
  fromCategoryId: null,
  toCategoryId: to,
  amountMinor,
});

describe('limits and rollover', () => {
  test('a limit without rollover restarts each period', () => {
    const r = run({ settings: [setting(TRAVEL, 20000, false)], spent: new Map([['1:1', 5000]]) });
    expect(r.get(1)!.get(TRAVEL)).toMatchObject({ spent: 5000, limit: 20000 });
    expect(r.get(2)!.get(TRAVEL)).toMatchObject({ spent: 0, limit: 20000 });
  });

  test('rollover adds what was left and subtracts overspending', () => {
    const r = run({
      settings: [setting(TRAVEL, 20000, true)],
      spent: new Map([['1:1', 5000], ['1:2', 40000]]),
    });
    expect(r.get(2)!.get(TRAVEL)!.limit).toBe(35000);
    expect(r.get(3)!.get(TRAVEL)!.limit).toBe(15000);
  });

  test('changing a limit does not rewrite past periods', () => {
    const r = run({ settings: [setting(TRAVEL, 20000, false), setting(TRAVEL, 30000, false, '2027-02-01')] });
    expect(r.get(1)!.get(TRAVEL)!.limit).toBe(20000);
    expect(r.get(2)!.get(TRAVEL)!.limit).toBe(30000);
  });
});

describe('envelope money', () => {
  test('rollover on keeps the remainder, rollover off returns it', () => {
    const moves = [assign(1, TRAVEL, 10000), assign(1, FOOD, 10000)];
    const spent = new Map([['1:1', 4000], ['2:1', 4000]]);
    const r = run({ settings: [setting(TRAVEL, null, true), setting(FOOD, null, false)], moves, spent });
    expect(r.get(2)!.get(TRAVEL)!.available).toBe(6000);
    expect(r.get(2)!.get(FOOD)!.available).toBe(0);
    // 100,000 at the start, 8,000 spent. Food's unused 6,000 is free again.
    expect(leftToAssign(92000, 0, r.get(2)!.values())).toBe(86000);
  });

  test('moving money changes both envelopes and nothing else', () => {
    const base = [assign(1, TRAVEL, 10000), assign(1, FOOD, 10000)];
    const move = { periodId: 1, fromCategoryId: FOOD, toCategoryId: TRAVEL, amountMinor: 3000 };
    const settings = [setting(TRAVEL, 10000, false), setting(FOOD, 10000, false)];
    const before = run({ settings, moves: base }).get(1)!;
    const after = run({ settings, moves: [...base, move] }).get(1)!;
    expect(after.get(TRAVEL)).toMatchObject({ available: 13000, limit: 13000 });
    expect(after.get(FOOD)).toMatchObject({ available: 7000, limit: 7000 });
    expect(leftToAssign(50000, 0, after.values())).toBe(leftToAssign(50000, 0, before.values()));
  });

  test('left to assign + envelopes + jars always equals the cash', () => {
    const r = run({ moves: [assign(1, TRAVEL, 10000), assign(1, FOOD, 2000)], spent: new Map([['1:1', 2500], ['2:1', 5000]]) });
    const states = [...r.get(1)!.values()];
    const cash = 42500;
    const jars = 5000;
    const positive = states.reduce((s, e) => s + Math.max(e.available, 0), 0);
    expect(leftToAssign(cash, jars, states) + positive + jars).toBe(cash);
  });

  test('limits alone never create envelope money', () => {
    const r = run({ settings: [setting(TRAVEL, 20000, true)], spent: new Map([['1:1', 5000]]) });
    expect(r.get(2)!.get(TRAVEL)).toMatchObject({ funded: false, available: 0 });
    expect(leftToAssign(10000, 0, r.get(2)!.values())).toBe(10000);
  });
});

describe('alerts', () => {
  const envelope = (spent: number, limit: number | null = 20000): EnvelopeState =>
    run({ settings: [setting(TRAVEL, limit, false)], spent: new Map([['1:1', spent]]) }).get(1)!.get(TRAVEL)!;
  const at = [90, 100];

  test('a 200 MAD travel budget alerts at 180 MAD, not before', () => {
    expect(decideAlert(envelope(17999), at, []).notify).toBeNull();
    expect(decideAlert(envelope(18000), at, [])).toEqual({ notify: 90, record: [90] });
  });

  test('100% and over the limit are separate alerts', () => {
    expect(decideAlert(envelope(20000), at, [90]).notify).toBe(100);
    expect(decideAlert(envelope(20001), at, [90, 100]).notify).toBe(OVER);
  });

  test('the same alert is never sent twice', () => {
    expect(decideAlert(envelope(19000), at, [90])).toEqual({ notify: null, record: [] });
    expect(decideAlert(envelope(30000), at, [90, 100, OVER])).toEqual({ notify: null, record: [] });
  });

  test('one large expense sends only the highest alert', () => {
    expect(decideAlert(envelope(25000), at, [])).toEqual({ notify: OVER, record: [90, 100, OVER] });
  });

  test('no limit and no funding means no alert', () => {
    expect(decideAlert(envelope(5000, null), at, []).notify).toBeNull();
    expect(envelopeStatus(envelope(5000, null))).toBe('none');
  });

  test('status wording matches the numbers', () => {
    expect([1000, 18000, 20000, 20001].map((s) => envelopeStatus(envelope(s)))).toEqual([
      'ok', 'near', 'reached', 'over',
    ]);
  });

  test('threshold input is validated', () => {
    expect(parseThresholds('100, 80 90')).toEqual([80, 90, 100]);
    expect(parseThresholds('0, 90')).toBeNull();
    expect(parseThresholds('abc')).toBeNull();
  });
});

describe('plan for several periods', () => {
  const total = (input: Partial<BudgetInput>, ids: number[]) => {
    const all = run(input);
    return plannedIn(ids.map((id) => all.get(id)!));
  };

  test('adds the limits and ignores envelopes without one', () => {
    const input = { settings: [setting(TRAVEL, 20000, false)], spent: new Map([['1:1', 5000], ['1:2', 7000], ['2:1', 900]]) };
    expect(total(input, [1])).toEqual({ limit: 20000, spent: 5000 });
    expect(total(input, [1, 2])).toEqual({ limit: 40000, spent: 12000 });
  });

  test('counts rolled over room once', () => {
    const input = { settings: [setting(TRAVEL, 20000, true)], spent: new Map([['1:1', 5000]]) };
    expect(total(input, [1, 2, 3]).limit).toBe(60000);
    expect(total(input, [2]).limit).toBe(35000);
  });
});
