import { useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';

export function useStoredState<T>(
  key: string,
  initialValue: T,
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) return JSON.parse(raw) as T;
    } catch {
      /* local storage can be blocked; fall back to memory */
    }
    return initialValue;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* quota or privacy mode; the app still works in memory */
    }
  }, [key, value]);

  return [value, setValue];
}
