
'use client';

/**
 * @component NotificationSetup
 * @description THE ACTIVE KEY (ARTA-005)
 * Triggers the notification manager upon identification.
 */

import { useEffect } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { setupNotifications } from '@/lib/notification-manager';

export function NotificationSetup() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  useEffect(() => {
    // Protocol 88: Pulse setup only after authentication settles
    if (!isUserLoading && user && firestore) {
      setupNotifications(firestore, user);
    }
  }, [user, isUserLoading, firestore]);

  return null;
}
