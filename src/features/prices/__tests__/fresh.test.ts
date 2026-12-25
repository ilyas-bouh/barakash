import { parseDecimal, toDecimalString } from '@/core/money/fraction';
import { pureSilverPrice, shownPrice } from '@/features/assets/logic/metals';
import { needsFetch } from '../logic/fresh';

const NOW = 1_000_000_000;
const ago = (minutes: number) => NOW - minutes * 60_000;

test('fetches only when the saved price is old', () => {
  expect(needsFetch(undefined, NOW)).toBe(true);
  expect(needsFetch({ source: 'online', quotedAt: ago(5) }, NOW)).toBe(false);
  expect(needsFetch({ source: 'online', quotedAt: ago(11) }, NOW)).toBe(true);
  expect(needsFetch({ source: 'manual', quotedAt: ago(600) }, NOW)).toBe(false);
  expect(needsFetch({ source: 'manual', quotedAt: ago(1500) }, NOW)).toBe(true);
});

test('shows gold as 18K and silver as 925', () => {
  expect(toDecimalString(shownPrice('gold', { price: '1200', karat: 24 }), 4)).toBe('900');
  expect(toDecimalString(shownPrice('silver', { price: '14', karat: null }), 4)).toBe('12.95');
  expect(toDecimalString(pureSilverPrice('12.95'), 4)).toBe('14');
  expect(toDecimalString(shownPrice('crypto', { price: '520491', karat: null }), 4)).toBe(toDecimalString(parseDecimal('520491'), 4));
});
