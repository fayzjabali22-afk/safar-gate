import { useEffect } from 'react';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import { initializeFirebase } from '@/firebase';
import { doc, updateDoc, arrayUnion, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { toast } from '@/hooks/use-toast';

export function useFCM() {
    useEffect(() => {
        const setupFCM = async () => {
            if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('Notification' in window)) return;

            try {
                const permission = await Notification.requestPermission();
                if (permission !== 'granted') return;

                let swRegistration = await navigator.serviceWorker.getRegistration('/firebase-messaging-sw.js');
                if (!swRegistration) {
                    swRegistration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', { scope: '/' });
                }

                await navigator.serviceWorker.ready;

                const { firebaseApp, firestore, auth } = initializeFirebase();
                const messaging = getMessaging(firebaseApp);

                const currentToken = await getToken(messaging, {
                    vapidKey: 'BJLsP7Yk_RP58YEc3v9cBcU6s7uHFbYc2Knc-xuZo6OQ371OVOFnd3DVrqHkbUupLtxR1cgONUwwA9PJygm1NaY',
                    serviceWorkerRegistration: swRegistration,
                });

                if (currentToken) {
                    onAuthStateChanged(auth, async (user) => {
                        if (user) {
                            await updateDoc(doc(firestore, 'users', user.uid), {
                                fcmTokens: arrayUnion(currentToken),
                                lastTokenUpdate: serverTimestamp(),
                            });
                        }
                    });

                    onMessage(messaging, (payload) => {
                        toast({ 
                            title: payload.notification?.title || 'إشعار جديد', 
                            description: payload.notification?.body || '' 
                        });
                    });
                }
            } catch (error) {
                console.error('[FCM] Setup error:', error);
            }
        };
        setupFCM();
    }, []);
}