'use client';

import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import { getApp } from 'firebase/app';
import { doc, updateDoc, arrayUnion, serverTimestamp, getDoc } from 'firebase/firestore';
import type { Firestore } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { toast } from '@/hooks/use-toast';

/**
 * @file src/lib/notification-manager.ts
 * @description SOVEREIGN NOTIFICATION ENGINE [STERILIZED SC-461]
 * Protocol 88: Resource Protection. Prevents duplicate token writes.
 * Protocol 16: Zero Chatter. Only critical logic execution.
 */

export const setupNotifications = async (
  firestore: Firestore,
  user: User
) => {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('Notification' in window)) {
    return;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    const app = getApp();
    const messaging = getMessaging(app);

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return;

    const currentToken = await getToken(messaging, {
      vapidKey: 'BJEZ0yGvX3Jz1F2s5r7eYJ3Xz9J2Yc6kZ8fQ1vA0wS9nC3bH4lG5jK8dF7gT6hR1oP9iU7eW6xZ_0',
      serviceWorkerRegistration: registration
    });
    
    if (currentToken) {
      const userDocRef = doc(firestore, 'users', user.uid);
      const userSnap = await getDoc(userDocRef);
      const existingTokens = userSnap.data()?.fcmTokens || [];

      // [PROTOCOL 88] Only write if the token is new to save server resources
      if (!existingTokens.includes(currentToken)) {
        await updateDoc(userDocRef, {
          fcmTokens: arrayUnion(currentToken),
          lastTokenUpdate: serverTimestamp()
        });
      }
    }

    onMessage(messaging, (payload) => {
      // Background and Foreground coordination handled via SW
      if (payload.notification) {
        toast({
          title: payload.notification.title || 'إشعار جديد',
          description: payload.notification.body,
        });
      }
    });

  } catch (error) {
    // Silent fail to maintain PWA stability (Protocol 13)
  }
};
