'use client';
    
import {
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  type DocumentReference,
  type CollectionReference,
  type SetOptions,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/**
 * @file src/firebase/non-blocking-updates.ts
 * @description THE REINFORCED WRITER (STERILIZED - V4.0)
 * [PROTOCOL 88]: Zero-block writes. Immediate local UI reflection.
 */

export function setDocumentNonBlocking(docRef: DocumentReference, data: any, options?: SetOptions) {
  setDoc(docRef, data, options || {}).catch(async (error) => {
    if (error.code === 'permission-denied' || error.code === 'not-found') return;
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: docRef.path,
      operation: options && 'merge' in options ? 'update' : 'create',
      requestResourceData: data,
    }));
  });
}

export function addDocumentNonBlocking(colRef: CollectionReference, data: any) {
  return addDoc(colRef, data).catch(async (error) => {
    if (error.code === 'permission-denied') return;
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: colRef.path,
      operation: 'create',
      requestResourceData: data,
    }));
  });
}

export function updateDocumentNonBlocking(docRef: DocumentReference, data: any) {
  updateDoc(docRef, data).catch(async (error) => {
    if (error.code === 'permission-denied' || error.code === 'not-found') return;
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: docRef.path,
      operation: 'update',
      requestResourceData: data,
    }));
  });
}

export function deleteDocumentNonBlocking(docRef: DocumentReference) {
  deleteDoc(docRef).catch(async (error) => {
    if (error.code === 'permission-denied' || error.code === 'not-found') return;
    errorEmitter.emit('permission-error', new FirestorePermissionError({
      path: docRef.path,
      operation: 'delete',
    }));
  });
}
