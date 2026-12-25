import { STRINGS } from '../strings';

const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join();

test('every text exists in all languages with the same placeholders', () => {
  for (const [key, [en, fr, ar]] of Object.entries(STRINGS)) {
    expect([key, en.trim() !== '', fr.trim() !== '', ar.trim() !== '']).toEqual([key, true, true, true]);
    expect([key, holes(fr), holes(ar)]).toEqual([key, holes(en), holes(en)]);
  }
});
