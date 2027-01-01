"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

export function useLocalStorage<T>(key: string, initialValue: T, validate?: (value: unknown) => boolean): [T, Dispatch<SetStateAction<T>>, boolean] {
  const [value, setValue] = useState<T>(initialValue);
  const [hydrated, setHydrated] = useState(false);
  const [initial] = useState(initialValue);
  const [validator] = useState<((value: unknown) => boolean) | undefined>(() => validate);

  useEffect(() => {
    const timeout = setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(key);
        if (stored) {
          const parsed = JSON.parse(stored) as unknown;
          setValue(!validator || validator(parsed) ? parsed as T : initial);
        } else {
          setValue(initial);
        }
      } catch {
        setValue(initial);
      }
      setHydrated(true);
    }, 0);
    return () => clearTimeout(timeout);
  }, [key, initial, validator]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      return;
    }
  }, [key, value, hydrated]);

  return [value, setValue, hydrated];
}
