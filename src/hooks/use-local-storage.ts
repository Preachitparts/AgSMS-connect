'use client';

import { useState, useEffect } from 'react';

export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T | ((val: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    // This function is the lazy initializer for useState.
    // It runs only once on the initial render.
    if (typeof window === 'undefined') {
      return initialValue;
    }
    try {
      const item = window.localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : initialValue;
    } catch (error) {
      console.warn(`Error reading localStorage key “${key}”:`, error);
      return initialValue;
    }
  });

  const setValue = (value: T | ((val: T) => T)) => {
    if (typeof window == 'undefined') {
      console.warn(
        `Tried setting localStorage key “${key}” even though environment is not a client`
      );
      return; // Return early if not in a browser environment
    }
    
    try {
      // Allow value to be a function so we have the same API as useState
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.warn(`Error setting localStorage key “${key}”:`, error);
    }
  };
  
  // This effect will run only on the client, after the initial render.
  // It handles the case where the component might be re-mounted with a different key.
  useEffect(() => {
    if (typeof window === 'undefined') {
        return;
    }
    try {
      const item = window.localStorage.getItem(key);
      const currentValue = item ? JSON.parse(item) : initialValue;
      setStoredValue(currentValue);
    } catch (error) {
       console.warn(`Error reading localStorage key “${key}”:`, error);
       setStoredValue(initialValue);
    }
    // We only want this to run when the key changes, not initialValue.
    // initialValue is only for the very first render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return [storedValue, setValue];
}
