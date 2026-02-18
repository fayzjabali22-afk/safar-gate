'use client';

/**
 * @file src/firebase/index.ts
 * @description SOVEREIGN FIREBASE BARREL [STERILIZED CMD-336]
 * Restored to a stable barrel configuration to resolve circular dependencies.
 * Exporting core SDKs and Hooks.
 */

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';
import { getStorage } from "firebase/storage";

export function initializeFirebase() {
  if (!getApps().length) {
    const app = initializeApp(firebaseConfig);
    return getSdks(app);
  }
  return getSdks(getApp());
}

function getSdks(app: any) {
  return {
    firebaseApp: app,
    auth: getAuth(app),
    firestore: getFirestore(app),
    functions: getFunctions(app),
    storage: getStorage(app),
  };
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './errors';
export * from './error-emitter';

export function useFunctions() {
  const { functions } = initializeFirebase();
  return functions;
}
