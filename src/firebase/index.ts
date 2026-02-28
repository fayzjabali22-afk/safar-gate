'use client';

/**
 * @file src/firebase/index.ts
 * @description THE MASTER BARREL (STERILIZED)
 */

export { firebaseConfig } from './config';
export { firebaseApp, auth, firestore, functions, storage } from './core';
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

export { useDoc } from './firestore/use-doc';
export { useCollection } from './firestore/use-collection';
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
 * @description Compatibility export for legacy calls.
 */
export function initializeFirebase() {
  const { firebaseApp, auth, firestore, functions, storage } = require('./core');
  return { firebaseApp, auth, firestore, functions, storage };
}
