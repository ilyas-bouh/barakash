import { numberToDecimal, readCoin, readMetal, readRate } from '../logic/parse';

test('writes numbers as decimals, including tiny ones', () => {
  expect(numberToDecimal(3636.98999)).toBe('3636.98999');
  expect(numberToDecimal(1.5e-7)).toBe('0.00000015');
  expect(numberToDecimal(1e21)).toBe('1000000000000000000000');
});

test('rejects anything that is not a positive number', () => {
  for (const bad of [0, -1, NaN, Infinity, '12', null, undefined, {}]) expect(numberToDecimal(bad)).toBeNull();
});

test('converts an ounce in USD to a gram in the app currency', () => {
  expect(readMetal({ price: 3110.34768, currency: 'USD' }, '10')).toBe('1000');
  expect(readMetal({ price: 3110.34768, currency: 'EUR' }, '10')).toBeNull();
  expect(readMetal('<html>', '10')).toBeNull();
});

test('reads exchange rates and coins, falling back to USD', () => {
  expect(readRate({ rates: { MAD: 10.25 } }, 'MAD')).toBe('10.25');
  expect(readRate({}, 'USD')).toBe('1');
  expect(readRate({ rates: {} }, 'MAD')).toBeNull();
  expect(readCoin({ bitcoin: { mad: 503739, usd: 48931 } }, 'bitcoin', 'MAD', null)).toBe('503739');
  expect(readCoin({ bitcoin: { usd: 100 } }, 'bitcoin', 'TND', '3.1')).toBe('310');
  expect(readCoin({}, 'bitcoin', 'MAD', '10')).toBeNull();
});
