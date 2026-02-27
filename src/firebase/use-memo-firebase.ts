'use client';

import { useRef } from 'react';

/**
 * @file src/firebase/use-memo-firebase.ts
 * @description SOVEREIGN STABILIZATION ENGINE [SC-453]
 * Ensures Firestore references and queries remain referentially stable between renders.
 * Prevents infinite loops in useCollection and useDoc hooks.
 * Protocol 88: Resource Protection.
 */

export function useMemoFirebase<T>(factory: () => T, dependencies: any[]): T {
  const ref = useRef<{ deps: any[]; value: T } | null>(null);

  const isChanged = !ref.current || dependencies.length !== ref.current.deps.length || 
    dependencies.some((dep, i) => dep !== ref.current!.deps[i]);

  if (isChanged) {
    ref.current = {
      deps: dependencies,
      value: factory(),
    };
  }

  return ref.current!.value;
}
