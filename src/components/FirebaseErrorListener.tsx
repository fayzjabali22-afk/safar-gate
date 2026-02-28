'use client';

import { useEffect } from 'react';
import { errorEmitter } from '../firebase/error-emitter';
import { FirestorePermissionError } from '../firebase/errors';

/**
 * @component FirebaseErrorListener
 * @description THE SILENT GUARDIAN (BYPASS BARREL - SC-486)
 * Uses relative imports to avoid the circular dependency loop in the barrel file.
 */
export function FirebaseErrorListener() {
  useEffect(() => {
    const handleError = (error: FirestorePermissionError) => {
      console.warn('[SOVEREIGN_SHIELD] Intercepted permission error to prevent crash:', error.message);
    };
    errorEmitter.on('permission-error', handleError);
    return () => {
      errorEmitter.off('permission-error', handleError);
    };
  }, []);
  return null;
}
