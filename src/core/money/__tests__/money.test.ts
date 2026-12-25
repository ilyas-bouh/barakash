import { frac, normalizeDecimalInput, parseDecimal, roundFrac, toDecimalString } from '../fraction';
import { currencyByCode, formatMoney, minorToPlain, parseAmount, percentOf } from '../money';

const MAD = currencyByCode('MAD');

test('parses amounts exactly, with no float drift', () => {
  expect(parseAmount('0.29', 2)).toBe(29);
  expect(parseAmount('1.1', 2)).toBe(110);
  expect(parseAmount('1234567.89', 2)).toBe(123456789);
  expect(parseAmount('1.234', 3)).toBe(1234);
});

test('accepts commas, grouping and Arabic digits', () => {
  expect(parseAmount('12,50', 2)).toBe(1250);
  expect(parseAmount('1 234,50', 2)).toBe(123450);
  expect(parseAmount('1,234.50', 2)).toBe(123450);
  expect(parseAmount('\u0661\u0662\u066b\u0665', 2)).toBe(1250);
});

test('rejects invalid, too precise and oversized input', () => {
  for (const bad of ['', 'abc', '-5', '1.234', '1.2.3', '99999999999999']) {
    expect(parseAmount(bad, 2)).toBeNull();
  }
  expect(normalizeDecimalInput('.5')).toBe('0.5');
});

test('rounds halves away from zero', () => {
  expect(roundFrac(frac(5, 10))).toBe(1n);
  expect(roundFrac(frac(-5, 10))).toBe(-1n);
  expect(roundFrac(frac(49, 100))).toBe(0n);
});

test('writes decimals back exactly', () => {
  expect(toDecimalString(parseDecimal('0.00003010'), 8)).toBe('0.0000301');
  expect(toDecimalString(parseDecimal('-12.5'), 2)).toBe('-12.5');
});

test('formats per language and currency', () => {
  expect(formatMoney(123450, MAD, 'en')).toBe('1,234.50\u00a0MAD');
  expect(formatMoney(-123450, MAD, 'fr')).toBe('\u22121\u202f234,50\u00a0MAD');
  expect(formatMoney(500000, currencyByCode('JPY'), 'en')).toBe('500,000\u00a0JPY');
  expect(formatMoney(20000, MAD, 'en', { trim: true, signed: true })).toBe('+200\u00a0MAD');
  expect(minorToPlain(-5, 2)).toBe('-0.05');
});

test('percentages round down, so 99.9% is not shown as 100%', () => {
  expect(percentOf(999, 1000)).toBe(99);
  expect(percentOf(1000, 1000)).toBe(100);
  expect(percentOf(5, 0)).toBe(100);
});
