'use client';

/**
 * @file src/firebase/index.ts
 * @description THE MASTER GATEWAY (DIAMOND STERILIZED - SC-487)
 * Pure export gateway. Circular dependencies strictly eliminated.
 */

// 1. Core instances
export { firebaseConfig } from './config';
export { firebaseApp, auth, firestore, functions, storage } from './core';

// 2. Provider and Hooks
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

// 3. Sovereign Utils & Sensors
export { errorEmitter } from './error-emitter';
export { FirestorePermissionError } from './errors';
export { useDoc } from './firestore/use-doc';
export { useCollection } from './firestore/use-collection';
export { 
  addDocumentNonBlocking, 
  updateDocumentNonBlocking, 
  setDocumentNonBlocking, 
  deleteDocumentNonBlocking 
} from './non-blocking-updates';

/**
 * Compatibility bridge for legacy components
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
