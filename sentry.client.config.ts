import * as Sentry from "@sentry/nextjs";
import { shouldAuditError } from "@/lib/sovereign-filter";

/**
 * @file sentry.client.config.ts
 * @description SOVEREIGN SENTRY ENGINE [STERILIZED SC-420]
 * Protocol 88 & 13: Enforcing Network Silence and Resource Protection.
 * Silences minor network flickers to focus on fatal sovereign crises.
 */

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN || "";

Sentry.init({
  dsn: SENTRY_DSN,
  
  // 1. Adaptive Sampling (Protocol 13: Battery & Data Saver)
  tracesSampleRate: 0.05, 
  replaysSessionSampleRate: 0.01,
  replaysOnErrorSampleRate: 1.0,
  
  // 2. [بروتوكول 88] المصفاة السيادية (The Sovereign Silencer)
  beforeSend(event, hint) {
    const error = hint.originalException;
    
    // إعدام التقارير التافهة أو الناتجة عن انقطاع الإنترنت اللحظي
    if (!shouldAuditError(error)) {
      return null; // صمت مطلق
    }
    
    // وصم التقرير بختم السيادة
    event.tags = { ...event.tags, sovereignty: "Diamond", status: "Audited" };
    
    return event; 
  },
  
  ignoreErrors: [
    "ResizeObserver loop limit exceeded",
    "Non-Error promise rejection",
    "OriginalError: aborted",
    "Network Error",
    "Failed to fetch",
    "timeout",
  ],
});
