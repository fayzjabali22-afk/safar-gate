import * as Sentry from "@sentry/nextjs";
import { shouldAuditError } from "@/lib/sovereign-filter";

/**
 * @file sentry.client.config.ts
 * @description SOVEREIGN SENTRY ENGINE [SC-412]
 * Protocol 88: Enforcing the "Silencer" - Negative Silence.
 * Captures ONLY fatal sovereign crises to protect resources.
 */

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN || "";

Sentry.init({
  dsn: SENTRY_DSN,
  
  // 1. Extreme Sampling Rate (Protocol 88 / Anti-Chattiness)
  tracesSampleRate: 0.05, // Only 5% of performance traces (Logistics Efficiency)
  replaysSessionSampleRate: 0.01, // Minimal visual recording
  replaysOnErrorSampleRate: 1.0, // Full capture only during fatal crashes
  
  // 2. The Forensic Filter (The Silencer)
  beforeSend(event, hint) {
    const error = hint.originalException;
    
    // Check if the error passes the Sovereign Forensic Test
    if (!shouldAuditError(error)) {
      // Internal Log only, zero network overhead
      return null; // Absolute Network Silence
    }
    
    // [SC-412] Trace Stamp: Tagging the event as Sovereign
    event.tags = { ...event.tags, sovereignty: "Diamond" };
    
    return event; 
  },
  
  // Anti-Spam protection for browser noise
  ignoreErrors: [
    "ResizeObserver loop limit exceeded",
    "Non-Error promise rejection",
    "OriginalError: aborted",
    "Network Error",
  ],
});
