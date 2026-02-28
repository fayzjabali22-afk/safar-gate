'use client';

/**
 * @file src/firebase/index.ts
 * @description THE MASTER BARREL (STERILIZED - SC-482)
 * Unified export point. No logic here, only routing to prevent cycles.
 */

export { firebaseConfig } from './config';
export { getFirebaseApp, getSdks } from './core';
export { 
  FirebaseProvider, 
  FirebaseClientProvider,
  useFirebase, 
  useAuth, 
  useFirestore, 
  useFunctions, 
  useStorage, 
  useUser 
} from './provider';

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
