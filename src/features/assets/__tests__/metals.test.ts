import { frac, parseDecimal, toDecimalString } from '@/core/money/fraction';
import { convertKarat, cryptoValue, goldValue, KARATS, ouncePriceToGram, price24k, pureGoldGrams, silverValue } from '../logic/metals';

const text = (f: ReturnType<typeof frac>, places = 6) => toDecimalString(f, places);

test('price24k = price18k / 0.75', () => {
  expect(text(price24k(parseDecimal('750'), 18))).toBe('1000');
  expect(text(price24k(parseDecimal('900'), 18))).toBe('1200');
});

test('converting to any karat and back changes nothing', () => {
  for (const from of KARATS) {
    for (const to of KARATS) {
      const back = convertKarat(convertKarat(parseDecimal('873.41'), from, to), to, from);
      expect(text(back)).toBe('873.41');
    }
  }
});

test('pure gold weight = weight * K / 24', () => {
  expect(text(pureGoldGrams(100_000, 18))).toBe('75');
  expect(text(pureGoldGrams(10_000, 21))).toBe('8.75');
  expect(text(pureGoldGrams(85_000, 24))).toBe('85');
});

test('gold is worth the same whichever karat the price was quoted in', () => {
  expect(goldValue(10_000, 18, { price: '900', karat: 18 }, 2)).toBe(900000);
  expect(goldValue(10_000, 18, { price: '1200', karat: 24 }, 2)).toBe(900000);
});

test('silver uses its fineness', () => {
  expect(silverValue(100_000, 9250, { price: '14', karat: null }, 2)).toBe(129500);
});

test('crypto keeps small quantities and tiny prices exact', () => {
  expect(cryptoValue('0.00000001', '1000000', 2)).toBe(1);
  expect(cryptoValue('1000000', '0.00012345', 2)).toBe(12345);
  expect(cryptoValue('0.1', '3', 2)).toBe(30);
});

test('converts an ounce price to a gram price', () => {
  expect(text(ouncePriceToGram('31.1034768', '10'), 4)).toBe('10');
});
