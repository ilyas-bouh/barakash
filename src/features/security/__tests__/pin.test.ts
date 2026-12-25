import { removePin, savePin, verifyPin } from '../data/pin';

const mockStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => { mockStore.set(key, value); },
  deleteItemAsync: async (key: string) => { mockStore.delete(key); },
}));
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: async (_: string, text: string) => jest.requireActual('crypto').createHash('sha256').update(text).digest('hex'),
  randomUUID: () => jest.requireActual('crypto').randomUUID(),
}));

beforeEach(async () => {
  mockStore.clear();
  jest.useFakeTimers({ now: 1_000_000 });
  await savePin('123456');
});
afterEach(() => jest.useRealTimers());

test('accepts the right PIN, refuses others, and never stores the PIN itself', async () => {
  expect(await verifyPin('123456')).toEqual({ ok: true });
  expect(await verifyPin('123457')).toEqual({ ok: false, waitSeconds: 0 });
  expect([...mockStore.values()].join()).not.toContain('123456');
});

test('five wrong tries start a growing delay that even the right PIN cannot skip', async () => {
  for (let i = 0; i < 4; i++) expect(await verifyPin('000000')).toEqual({ ok: false, waitSeconds: 0 });
  expect(await verifyPin('000000')).toEqual({ ok: false, waitSeconds: 30 });
  expect(await verifyPin('123456')).toEqual({ ok: false, waitSeconds: 30 });
  jest.setSystemTime(1_000_000 + 30_000);
  expect(await verifyPin('000000')).toEqual({ ok: false, waitSeconds: 60 });
  jest.setSystemTime(1_000_000 + 90_000);
  expect(await verifyPin('123456')).toEqual({ ok: true });
  expect(await verifyPin('000000')).toEqual({ ok: false, waitSeconds: 0 });
});

test('a removed PIN no longer opens the app', async () => {
  await removePin();
  expect(await verifyPin('123456')).toMatchObject({ ok: false });
  expect(mockStore.has('pin.hash')).toBe(false);
});
