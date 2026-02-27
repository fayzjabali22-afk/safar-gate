
'use client';

/**
 * @file src/lib/sovereign-filter.ts
 * @description THE FORENSIC ERROR FILTER [STERILIZED SC-463]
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
    "permission-denied", // Protocol 20: Permission errors are handled via UI, not crashes
    "quota exceeded"
  ];
  return minorPatterns.some(pattern => msg.includes(pattern));
};

export const isThirdPartyExtension = (error: any): boolean => {
  const stack = error?.stack || "";
  return (
    stack.includes('extensions/') || 
    stack.includes('chrome-extension://') || 
    stack.includes('moz-extension://') ||
    stack.includes('safari-extension://')
  );
};

/**
 * Determines if an error is critical enough to be sent to the Black Box (Sentry).
 * Enforces Protocol 88: Zero Network Chatter for trivial issues.
 */
export const shouldAuditError = (error: any): boolean => {
  if (!error) return false;
  
  // Rule 1: Ignore known minor patterns
  if (isMinorError(error)) return false;
  
  // Rule 2: Ignore browser extension noise
  if (isThirdPartyExtension(error)) return false;
  
  // Rule 3: Fatal errors (TypeErrors, ReferenceErrors, Internal Failures)
  return true; 
};
