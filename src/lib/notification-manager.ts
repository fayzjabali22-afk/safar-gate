'use client';

import { getMessaging, getToken } from 'firebase/messaging';
import { doc, arrayUnion, serverTimestamp } from 'firebase/firestore';
import { getAuth, type User } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getApp } from 'firebase/app';
import { updateDocumentNonBlocking } from '@/firebase';

// This function will be called from a client component, likely the main layout.
export async function setupNotifications(): Promise<void> {
  // 1. Ensure we are in a browser environment
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    console.log('Browser does not support notifications or service workers.');
    return;
  }

  const auth = getAuth();
  const firestore = getFirestore();
  const app = getApp();
  const user = auth.currentUser;

  // 2. We only proceed if a user is logged in
  if (!user) {
    return;
  }

  try {
    // 3. Request permission from the user
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      console.log('Notification permission was denied.');
      return;
    }

    // 4. Get the unique device token (FCM Token)
    const messaging = getMessaging(app);
    
    // SOVEREIGN FIX: Remove the hardcoded vapidKey.
    // The getToken function will automatically use the key from the Firebase configuration
    // provided during initialization, which prevents the InvalidAccessError.
    const currentToken = await getToken(messaging);

    if (currentToken) {
      // 5. Save the token securely to the user's document in Firestore
      const userRef = doc(firestore, 'users', user.uid);
      
      // Use arrayUnion to add the token only if it's not already present.
      // This prevents duplicate tokens for the same device.
      updateDocumentNonBlocking(userRef, {
        fcmTokens: arrayUnion(currentToken),
        lastTokenUpdate: serverTimestamp()
      });
      
      console.log('Notification token saved successfully.');

    } else {
      console.log('No registration token available. Request permission to generate one.');
    }
  } catch (error) {
    console.error('An error occurred while setting up notifications:', error);
  }
}
