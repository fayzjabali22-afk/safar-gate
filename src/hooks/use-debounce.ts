'use client';

import { useState, useEffect } from 'react';

/**
 * @hook useDebounce
 * @description THE REINFORCED PULSE THROTTLE (PROTOCOL 88 - SC-845)
 * Prevents network chatter by delaying state updates.
 */
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}
