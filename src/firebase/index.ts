'use client';

/**
 * @file src/firebase/index.ts
 * @description THE SOVEREIGN MASTER BARREL (CLEANSED)
 */

// 1. Core exports
export { firebaseConfig } from './config';
export { firebaseApp, auth, firestore, functions, storage } from './core';

// 2. Provider exports (From physical locations to prevent circularity)
export { FirebaseProvider, useFirebase, useAuth, useFirestore, useFunctions, useStorage, useUser, useFirebaseApp } from './provider';
export { FirebaseClientProvider } from './client-provider';

// 3. Data Hooks
export { useDoc } from './firestore/use-doc';
export { useCollection } from './firestore/use-collection';

// 4. Utils
export { errorEmitter } from './error-emitter';
export { FirestorePermissionError } from './errors';
export { 
  addDocumentNonBlocking, 
  updateDocumentNonBlocking, 
  setDocumentNonBlocking, 
  deleteDocumentNonBlocking 
} from './non-blocking-updates';

/**
 * Legacy compatibility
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
