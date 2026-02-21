'use client';

import { useEffect } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { setupNotifications } from '@/lib/notification-manager';

/**
 * @file src/components/notification-setup.tsx
 * @description THE NOTIFICATION SENSOR [SC-427]
 * Component responsible for triggering the notification permission flow
 * and registering FCM tokens to the user's profile.
 * Protocol 16: Silent Logic execution.
 */
export function NotificationSetup() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  useEffect(() => {
    // Only attempt setup if user is authenticated and firestore is ready
    if (!isUserLoading && user && firestore) {
      // Small delay to ensure the browser environment is fully settled
      const timer = setTimeout(() => {
        setupNotifications(firestore, user);
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [user, isUserLoading, firestore]);

  // This component has no UI footprint (Dumb Logic)
  return null;
}
