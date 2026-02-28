'use client';

import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getFunctions, type Functions } from 'firebase/functions';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { firebaseConfig } from './config';

/**
 * @file src/firebase/core.ts
 * @description THE ABSOLUTE LOGICAL ROOT (LEAF NODE - SC-487)
 * Dependency-free initialization. The ONLY place initializeApp is called.
 * This file is a leaf node and MUST NOT import from any other app file except config.
 */

const app: FirebaseApp = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const firebaseApp: FirebaseApp = app;
export const auth: Auth = getAuth(app);
export const firestore: Firestore = getFirestore(app);
export const functions: Functions = getFunctions(app);
export const storage: FirebaseStorage = getStorage(app);
