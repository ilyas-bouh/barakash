import { assetValueOn, netWorthOn, savingsRate, type AssetInput, type NetWorthInput, type QuoteInput } from '../logic/networth';

const gold: AssetInput = {
  id: 1, kind: 'gold', weightMg: 10_000, karat: 24, fineness: null, coinId: null, quantity: null,
  purchaseMinor: 1_000_000, purchaseDate: '2027-01-10', disposedDate: null,
};
const quote = (price: string, date: string, quotedAt: number): QuoteInput => ({
  kind: 'gold', assetKey: 'gold', price, karat: 24, date, quotedAt,
});
const base: NetWorthInput = {
  cash: [{ date: '2027-01-01', amount: 5_000_000 }, { date: '2027-01-10', amount: -1_000_000 }],
  owedToMe: [{ date: '2027-01-05', amount: 200_000 }],
  iOwe: [{ date: '2027-01-06', amount: 50_000 }],
  assets: [gold],
  quotes: [quote('1100', '2027-02-01', 1), quote('1200', '2027-03-01', 2)],
  exponent: 2,
};

test('uses the price known on each date', () => {
  expect(assetValueOn(gold, base.quotes, '2027-01-15', 2)).toMatchObject({ minor: 1_000_000, source: 'purchase' });
  expect(assetValueOn(gold, base.quotes, '2027-02-15', 2)).toMatchObject({ minor: 1_100_000, source: 'quote' });
  expect(assetValueOn(gold, base.quotes, '2027-03-15', 2).minor).toBe(1_200_000);
});

test('buying gold from an account does not change net worth', () => {
  expect(netWorthOn(base, '2027-01-09').total).toBe(5_150_000);
  expect(netWorthOn(base, '2027-01-10').total).toBe(5_150_000);
});

test('debts raise or lower net worth', () => {
  const p = netWorthOn(base, '2027-03-15');
  expect(p.total).toBe(p.cash + p.gold + 200_000 - 50_000);
});

test('sold assets stop counting on the day of sale', () => {
  const sold = { ...base, assets: [{ ...gold, disposedDate: '2027-02-10' }] };
  expect(netWorthOn(sold, '2027-02-09').gold).toBe(1_100_000);
  expect(netWorthOn(sold, '2027-02-10').gold).toBe(0);
});

test('savings rate', () => {
  expect(savingsRate(1000, 750)).toBe(25);
  expect(savingsRate(1000, 1500)).toBe(-50);
  expect(savingsRate(0, 100)).toBeNull();
});
