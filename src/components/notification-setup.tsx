'use client';

import { useEffect } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { setupNotifications } from '@/lib/notification-manager';

/**
 * @file src/components/notification-setup.tsx
 * @description THE NOTIFICATION SENSOR [SC-461 - STERILE]
 * Component responsible for triggering the notification permission flow.
 * Protocol 18: Dumb Logic. Zero visual footprint.
 * Protocol 16: Optimized for silent execution.
 */
export function NotificationSetup() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  useEffect(() => {
    // Protocol 88: Delayed activation to prioritize initial hydration and LCP
    if (!isUserLoading && user && firestore) {
      const timer = setTimeout(() => {
        setupNotifications(firestore, user);
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [user, isUserLoading, firestore]);

  // This component has NO UI footprint. It is a logic-only conduit.
  return null;
}
