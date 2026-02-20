
import * as Sentry from "@sentry/nextjs";
import { shouldAuditError } from "@/lib/sovereign-filter";

/**
 * @file sentry.client.config.ts
 * @description SOVEREIGN SENTRY ENGINE [SC-412]
 * Protocol 88: Enforcing quiet operation and resource protection.
 */

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN || "";

Sentry.init({
  dsn: SENTRY_DSN,
  
  // 1. Sampling Rate Control (Protocol 88)
  tracesSampleRate: 0.1, // Only 10% of performance traces
  replaysSessionSampleRate: 0.05, // High resource protection
  replaysOnErrorSampleRate: 1.0, // Capture only when fatal
  
  // 2. The Sovereign Filter (Logic Gate)
  beforeSend(event, hint) {
    const error = hint.originalException;
    
    // Check if the error passes the Sovereign Forensic Test
    if (!shouldAuditError(error)) {
      console.warn("🚨 [SC-412] Silent Execution: Minor error ignored per Protocol 88.");
      return null; // Absolute silence
    }
    
    return event; // Report fatal sovereign crises only
  },
  
  // Anti-Spam protection
  ignoreErrors: [
    "Non-Error promise rejection",
    "OriginalError: aborted",
  ],
});
