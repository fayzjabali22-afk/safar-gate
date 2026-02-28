'use client';

/**
 * @file src/firebase/index.ts
 * @description THE SOVEREIGN MASTER BARREL (STERILIZED - SC-486)
 * This file centralizes all Firebase exports to ensure a Single Source of Truth (SSOT)
 * and prevent circular dependencies.
 */

// 1. Core Config & Apps
export { firebaseConfig } from './config';
export { firebaseApp, auth, firestore, functions, storage } from './core';

// 2. Providers & Client Wrappers
export { FirebaseProvider, useFirebase, useAuth, useFirestore, useFunctions, useStorage, useUser, useFirebaseApp } from './provider';
export { FirebaseClientProvider } from './client-provider';

// 3. Data Hooks (Sensors)
export { useDoc } from './firestore/use-doc';
export { useCollection } from './firestore/use-collection';

// 4. Utilities & Errors
export { errorEmitter } from './error-emitter';
export { FirestorePermissionError } from './errors';
export { 
  addDocumentNonBlocking, 
  updateDocumentNonBlocking, 
  setDocumentNonBlocking, 
  deleteDocumentNonBlocking 
} from './non-blocking-updates';

/**
 * @function initializeFirebase
 * @description Compatibility export for legacy calls. Returns the core SDK instances.
 */
export function initializeFirebase() {
  return { 
    firebaseApp: require('./core').firebaseApp, 
    auth: require('./core').auth, 
    firestore: require('./core').firestore, 
    functions: require('./core').functions, 
    storage: require('./core').storage 
  };
}
