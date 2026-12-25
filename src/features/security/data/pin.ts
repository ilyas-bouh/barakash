import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

const HASH = 'pin.hash';
const SALT = 'pin.salt';
const TRIES = 'pin.tries';
const WAIT_UNTIL = 'pin.waitUntil';
const FREE_TRIES = 5;

export const PIN_LENGTH = 6;

const hash = (pin: string, salt: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);

/** The PIN is never stored: only a salted hash, inside the phone's secure storage. */
export const savePin = async (pin: string) => {
  const salt = Crypto.randomUUID();
  await SecureStore.setItemAsync(SALT, salt);
  await SecureStore.setItemAsync(HASH, await hash(pin, salt));
  await clearTries();
};

const clearTries = async () => {
  await SecureStore.deleteItemAsync(TRIES);
  await SecureStore.deleteItemAsync(WAIT_UNTIL);
};

export const removePin = async () => {
  await SecureStore.deleteItemAsync(HASH);
  await SecureStore.deleteItemAsync(SALT);
  await clearTries();
};

export type PinResult = { ok: true } | { ok: false; waitSeconds: number };

/** After five wrong tries, each new one waits longer: 30 s, 1 min, 2 min, up to 15 min. */
export const verifyPin = async (pin: string): Promise<PinResult> => {
  const waitUntil = Number((await SecureStore.getItemAsync(WAIT_UNTIL)) ?? 0);
  const waiting = Math.ceil((waitUntil - Date.now()) / 1000);
  if (waiting > 0) return { ok: false, waitSeconds: Math.min(waiting, 900) };
  const salt = await SecureStore.getItemAsync(SALT);
  if (salt && (await SecureStore.getItemAsync(HASH)) === (await hash(pin, salt))) {
    await clearTries();
    return { ok: true };
  }
  const tries = Number((await SecureStore.getItemAsync(TRIES)) ?? 0) + 1;
  await SecureStore.setItemAsync(TRIES, String(tries));
  if (tries < FREE_TRIES) return { ok: false, waitSeconds: 0 };
  const waitSeconds = Math.min(30 * 2 ** (tries - FREE_TRIES), 900);
  await SecureStore.setItemAsync(WAIT_UNTIL, String(Date.now() + waitSeconds * 1000));
  return { ok: false, waitSeconds };
};
