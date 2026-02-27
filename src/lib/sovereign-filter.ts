'use client';

/**
 * @file src/lib/sovereign-filter.ts
 * @description THE FORENSIC ERROR FILTER [STERILIZED SC-464]
 * Implementation of Protocol 88: Silencing minor noise.
 * Protocol 20: Ensures only FATAL system crises reach the Black Box.
 */

export const isMinorError = (error: any): boolean => {
  const msg = (error?.message || String(error)).toLowerCase();
  const minorPatterns = [
    "404",
    "failed to fetch",
    "network request failed",
    "resizeobserver",
    "top.location.origin",
    "cancelled",
    "aborted",
    "timeout",
    "loading chunk",
    "permission-denied",
    "quota exceeded"
  ];
  return minorPatterns.some(pattern => msg.includes(pattern));
};

export const isThirdPartyExtension = (error: any): boolean => {
  const stack = error?.stack || "";
  const patterns = ['extensions/', 'chrome-extension://', 'moz-extension://', 'safari-extension://'];
  return patterns.some(p => stack.includes(p));
};

/**
 * Determines if an error is critical enough to be sent to the Black Box (Sentry).
 * Enforces Protocol 88: Zero Network Chatter for trivial issues.
 */
export const shouldAuditError = (error: any): boolean => {
  if (!error) return false;
  if (isMinorError(error)) return false;
  if (isThirdPartyExtension(error)) return false;
  return true; 
};
