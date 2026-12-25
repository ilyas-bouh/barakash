import { router, type Href } from 'expo-router';

/** One place for navigation, so paths and parameters stay consistent. */
export const go = (path: string, params?: Record<string, string | number | null | undefined>) => {
  const query = Object.entries(params ?? {})
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join('&');
  router.push((query ? `${path}?${query}` : path) as Href);
};

export const back = () => (router.canGoBack() ? router.back() : router.replace('/' as Href));

export const toId = (value: string | string[] | undefined): number | undefined => {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(n) && n > 0 ? n : undefined;
};

/** Returns to a tab and closes the screens above it, used after deleting what they showed. */
export const returnTo = (path: string) => router.dismissTo(path as Href);
