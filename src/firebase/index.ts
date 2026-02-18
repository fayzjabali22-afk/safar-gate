'use client';

/**
 * @file src/firebase/index.ts
 * @description SOVEREIGN FIREBASE BARREL [STERILIZED CMD-337]
 * Restored to a pure barrel configuration to resolve circular dependencies.
 * Exporting core SDKs and Hooks. No logic implementation.
 */

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './errors';
export * from './error-emitter';

import { initializeFirebase } from './provider';

/**
 * Helper hook to get the Functions instance.
 * Reuses initializeFirebase logic from provider.
 */
export function useFunctions() {
  const { functions } = initializeFirebase();
  return functions;
}
