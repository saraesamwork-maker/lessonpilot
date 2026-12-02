import { useCallback, useEffect, useState } from 'react';

/** localStorage that never throws (private windows, blocked storage). */
export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function useStored<T>(key: string, initial: T, migrate?: (v: T) => T): [T, (v: T | ((p: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => { const v = readJson(key, initial); return migrate ? migrate(v) : v; });
  useEffect(() => { writeJson(key, value); }, [key, value]);
  const set = useCallback((v: T | ((p: T) => T)) => setValue(v), []);
  return [value, set];
}

export const uid = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`);
