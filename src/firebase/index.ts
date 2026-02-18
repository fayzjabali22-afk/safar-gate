'use client';

/**
 * @file src/firebase/index.ts
 * @description SOVEREIGN FIREBASE BARREL [STERILIZED CMD-337]
 * Decoupled from initialization to prevent Webpack runtime cycles.
 */

export * from './init';
export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './errors';
export * from './error-emitter';

// Helper hook - Safely uses init to avoid barrel cycles
import { initializeFirebase } from './init';
export function useFunctions() {
  const { functions } = initializeFirebase();
  return functions;
}
