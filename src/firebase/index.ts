'use client';

/**
 * @file src/firebase/index.ts
 * @description THE SOVEREIGN MASTER BARREL (STERILIZED - SC-486)
 * This file acts ONLY as a clean export gateway. It must NEVER be imported 
 * by files within the src/firebase directory to prevent circular dependencies.
 */

// 1. Core instances from the absolute source
export { firebaseConfig } from './config';
export { firebaseApp, auth, firestore, functions, storage } from './core';

// 2. Provider and Hooks from source files
export { 
  FirebaseProvider, 
  useFirebase, 
  useAuth, 
  useFirestore, 
  useFunctions, 
  useStorage, 
  useUser, 
  useFirebaseApp 
} from './provider';

export { FirebaseClientProvider } from './client-provider';

// 3. Data Sensors
export { useDoc } from './firestore/use-doc';
export { useCollection } from './firestore/use-collection';

// 4. Sovereign Utils
export { errorEmitter } from './error-emitter';
export { FirestorePermissionError } from './errors';
export { 
  addDocumentNonBlocking, 
  updateDocumentNonBlocking, 
  setDocumentNonBlocking, 
  deleteDocumentNonBlocking 
} from './non-blocking-updates';

/**
 * Legacy compatibility bridge
 */
export function initializeFirebase() {
  const core = require('./core');
  return { 
    firebaseApp: core.firebaseApp, 
    auth: core.auth, 
    firestore: core.firestore, 
    functions: core.functions, 
    storage: core.storage 
  };
}
