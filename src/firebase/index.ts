'use client';

/**
 * @file src/firebase/index.ts
 * @description THE MASTER GATEWAY (DIAMOND STERILIZED - SC-487)
 * Circular dependencies strictly eliminated. This is the pure exit barrel.
 * Components should import from here to maintain architectural consistency.
 */

// 1. Core Services (Leaf Nodes)
export { firebaseConfig } from './config';
export { firebaseApp, auth, firestore, functions, storage } from './core';

// 2. Providers and Global Hooks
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

// 3. Infrastructure Bridge
export { FirebaseClientProvider } from './client-provider';
export { errorEmitter } from './error-emitter';
export { FirestorePermissionError } from './errors';

// 4. Managed Sensors (Logic Layer)
export { useDoc } from './firestore/use-doc';
export { useCollection } from './firestore/use-collection';
export { 
  addDocumentNonBlocking, 
  updateDocumentNonBlocking, 
  setDocumentNonBlocking, 
  deleteDocumentNonBlocking 
} from './non-blocking-updates';

/**
 * Compatibility bridge for legacy initialization requirements.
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
