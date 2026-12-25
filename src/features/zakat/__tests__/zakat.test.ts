import { diffDays } from '@/core/dates/dates';
import { fromHijri, hawlDueDate, toHijri } from '../logic/hijri';
import { calculateZakat, isPriceStale, missingPrices, zakatOn, type ZakatInput } from '../logic/zakat';

// 1,000 MAD per gram of 24k makes nisab exactly 85,000.00 MAD.
const NISAB = 8_500_000;
const input = (over: Partial<ZakatInput> = {}): ZakatInput => ({
  exponent: 2,
  goldPrice: { price: '750', karat: 18 },
  silverPrice: '14',
  cash: 0, savings: 0, jars: 0, gold: [], silver: [], crypto: 0, other: 0, receivables: 0, debts: 0,
  nisabBasis: 'gold', yearType: 'lunar', includeJewelry: false, deductDebts: true, includeJars: true,
  ...over,
});

describe('nisab', () => {
  test('is 85 g of pure gold, converted from any karat', () => {
    expect(calculateZakat(input()).nisab).toBe(NISAB);
    expect(calculateZakat(input({ goldPrice: { price: '1000', karat: 24 } })).nisab).toBe(NISAB);
  });
  test('can use 595 g of pure silver', () => {
    expect(calculateZakat(input({ nisabBasis: 'silver' })).nisab).toBe(833_000);
  });
  test('just below: nothing is due', () => {
    expect(calculateZakat(input({ cash: NISAB - 1 }))).toMatchObject({ reachesNisab: false, due: 0 });
  });
  test('exactly at: 2.5% is due', () => {
    expect(calculateZakat(input({ cash: NISAB }))).toMatchObject({ reachesNisab: true, due: 212_500 });
  });
  test('just above: 2.5% is due', () => {
    expect(calculateZakat(input({ cash: NISAB + 1 }))).toMatchObject({ reachesNisab: true, due: 212_500 });
    expect(calculateZakat(input({ cash: NISAB + 100 })).due).toBe(212_503);
  });
});

test('a solar year uses 2.577%', () => {
  expect(calculateZakat(input({ cash: 10_000_000, yearType: 'solar' })).due).toBe(257_700);
  expect(zakatOn(10_000_000, 'lunar')).toBe(250_000);
});

test('debts are deducted by default and can be ignored', () => {
  const wealth = { cash: NISAB + 100_000, debts: 200_000 };
  expect(calculateZakat(input(wealth))).toMatchObject({ net: NISAB - 100_000, due: 0 });
  expect(calculateZakat(input({ ...wealth, deductDebts: false }))).toMatchObject({ debts: 0, reachesNisab: true });
});

test('jewelry is left out by default but still listed', () => {
  const gold = [
    { id: 'a', name: 'Bar', weightMg: 100_000, karat: 24, jewelry: false },
    { id: 'b', name: 'Ring', weightMg: 10_000, karat: 18, jewelry: true },
  ];
  const without = calculateZakat(input({ gold }));
  expect(without.assets).toBe(10_000_000);
  expect(without.lines.find((l) => l.label === 'Ring')).toMatchObject({ included: false, reason: 'jewelry', amount: 750_000 });
  expect(calculateZakat(input({ gold, includeJewelry: true })).assets).toBe(10_750_000);
});

test('jars count by default and can be left out', () => {
  expect(calculateZakat(input({ jars: 50_000 })).assets).toBe(50_000);
  expect(calculateZakat(input({ jars: 50_000, includeJars: false })).assets).toBe(0);
});

test('the breakdown adds up to the net amount', () => {
  const r = calculateZakat(input({
    cash: 1_234_567, savings: 7_654_321, jars: 111, crypto: 999, other: 5, receivables: 42, debts: 77,
    silver: [{ id: 's', name: 'Coins', weightMg: 100_000, fineness: 9250, jewelry: false }],
  }));
  expect(r.lines.filter((l) => l.included).reduce((s, l) => s + l.amount, 0)).toBe(r.net);
});

test('asks only for the prices it needs', () => {
  expect(missingPrices(input({ goldPrice: null }))).toEqual(['goldPrice']);
  expect(missingPrices(input({ silverPrice: null }))).toEqual([]);
  expect(missingPrices(input({ silverPrice: null, nisabBasis: 'silver' }))).toEqual(['silverPrice']);
  expect(() => calculateZakat(input({ goldPrice: null }))).toThrow();
});

test('prices are stale after 7 days', () => {
  const day = 86_400_000;
  expect(isPriceStale(0, 7 * day)).toBe(false);
  expect(isPriceStale(0, 7 * day + 1)).toBe(true);
});

describe('hawl', () => {
  test('converts known dates', () => {
    // 1 Muharram 1446 and 1 Ramadan 1446 in the Umm al-Qura calendar.
    expect(toHijri('2024-07-07')).toEqual({ year: 1446, month: 1, day: 1 });
    expect(toHijri('2025-03-01')).toEqual({ year: 1446, month: 9, day: 1 });
    expect(fromHijri({ year: 1446, month: 9, day: 1 })).toBe('2025-03-01');
  });
  test('a lunar year is 354 or 355 days, a solar year keeps the date', () => {
    for (const start of ['2025-03-01', '2026-01-15', '2027-06-30']) {
      expect([353, 354, 355]).toContain(diffDays(start, hawlDueDate(start, 'lunar')));
    }
    expect(hawlDueDate('2028-02-29', 'solar')).toBe('2029-02-28');
  });
  test('the day adjustment is reversible', () => {
    expect(fromHijri(toHijri('2026-05-10', -1), -1)).toBe('2026-05-10');
  });
});
