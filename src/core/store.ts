import { useMemo } from 'react';
import { create } from 'zustand';
import { db } from './db/client';
import type { AppDb } from './db/types';

export interface Toast {
  id: number;
  message: string;
  tone: 'default' | 'attention' | 'danger';
  action?: { label: string; run: () => void };
}

interface UiState {
  /** Goes up after every write, so screens read the database again. */
  version: number;
  toast: Toast | null;
  locked: boolean;
}

/** Interface state only. All data lives in SQLite. */
export const useUi = create<UiState>(() => ({ version: 0, toast: null, locked: false }));

export const refresh = () => useUi.setState((s) => ({ version: s.version + 1 }));

let toastId = 0;
export const showToast = (message: string, options: Partial<Pick<Toast, 'tone' | 'action'>> = {}) =>
  useUi.setState({ toast: { id: (toastId += 1), message, tone: 'default', ...options } });
export const hideToast = (id: number) =>
  useUi.setState((s) => (s.toast?.id === id ? { toast: null } : s));

/** Reads from the database and reads again after any write. */
export const useDb = <T,>(query: (db: AppDb) => T, deps: readonly unknown[] = []): T => {
  const version = useUi((s) => s.version);
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
  return useMemo(() => query(db), [version, ...deps]);
};
