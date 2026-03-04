'use client';
import { initializeFirebase } from '@/firebase';
import { getAnalytics, logEvent as firebaseLogEvent, isSupported } from "firebase/analytics";

let analytics: any;

/**
 * @file src/lib/analytics.ts
 * @description THE REINFORCED SENSOR (SC-633-ZERO-SILENCE)
 * [SC-633]: Added catch block to isSupported to prevent silent boot failures.
 */

// A one-time check to see if analytics is supported.
isSupported().then(supported => {
  if (supported) {
    const { firebaseApp } = initializeFirebase();
    analytics = getAnalytics(firebaseApp);
  }
}).catch(err => {
  console.warn("[Sovereign Analytics] Support check rupture (Non-critical):", err.message);
});


/**
 * Logs a custom analytics event.
 * Ensures that analytics is supported by the browser before attempting to log.
 * @param eventName - The name of the event to log.
 * @param eventParams - An object containing additional data to log with the event.
 */
export const logEvent = (eventName: string, eventParams?: { [key: string]: any }) => {
  // Only proceed if analytics has been initialized.
  if (!analytics) {
    return;
  }
  
  // This function doesn't return anything. The logging happens in the background.
  firebaseLogEvent(analytics, eventName, eventParams);
}
