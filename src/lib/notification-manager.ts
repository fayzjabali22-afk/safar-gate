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
    
    // IMPORTANT: You need to generate this VAPID key in your Firebase project settings
    // under Cloud Messaging > Web configuration and paste it here.
    const vapidKey = "BPE3w_kYw5q0x4ZcR0f3j1L7n5mQ_gJ5hR6yW4pT8zC4kX7vN_bS9iF_jO3d_R2tA1Z_wB-lI9E0o4";
    
    const currentToken = await getToken(messaging, { vapidKey });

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
