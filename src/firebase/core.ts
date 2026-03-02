'use client';

import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { 
  initializeFirestore, 
  persistentLocalCache, 
  persistentMultipleTabManager, 
  getFirestore, 
  type Firestore 
} from 'firebase/firestore';
import { getFunctions, type Functions } from 'firebase/functions';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { firebaseConfig } from './config';

/**
 * @file src/firebase/core.ts
 * @description THE ABSOLUTE LOGICAL ROOT (LEAF NODE - SC-532-PART2)
 * Dependency-free initialization. Enhanced with Offline Persistence for Protocol 88.
 */

const app: FirebaseApp = !getApps().length ? initializeApp(firebaseConfig) : getApp();

let db: Firestore;

try {
    // [SC-532-PART2] Sovereign Initialization with Offline Persistence (Protocol 88 & Offline-First)
    // Multi-tab manager is essential for PWA consistency across browser tabs.
    db = initializeFirestore(app, {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
    });
} catch (error: any) {
    // Protocol 20: No swallowed exceptions. Fallback to default if persistence fails.
    console.error("[Firestore Persistence Error]: Failed to enable offline cache. Falling back to default initialization.", error);
    db = getFirestore(app); 
}

export const firebaseApp: FirebaseApp = app;
export const auth: Auth = getAuth(app);
export const firestore: Firestore = db;
export const functions: Functions = getFunctions(app, 'us-central1'); 
export const storage: FirebaseStorage = getStorage(app);
