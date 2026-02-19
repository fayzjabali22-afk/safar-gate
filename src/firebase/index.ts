
'use client';

/**
 * @file src/firebase/index.ts
 * @description PURE EXPORT BARREL [STERILIZED CMD-341]
 * Logic moved to provider.tsx to prevent circular dependency crashes.
 */

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './errors';
export * from './error-emitter';

import { initializeFirebase } from './provider';

export function useFunctions() {
  const { functions } = initializeFirebase();
  return functions;
}
