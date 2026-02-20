'use client';

/**
 * @file src/lib/sovereign-filter.ts
 * @description THE FORENSIC ERROR FILTER [SC-412]
 * Implementation of Protocol 88: Silencing minor and third-party noise.
 * Protocol 16: Sterilized patterns for absolute network quietness.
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

export const shouldAuditError = (error: any): boolean => {
  // Protocol 88 logic: If it's minor or third-party, return FALSE (Silent)
  if (!error) return false;
  
  if (isMinorError(error) || isThirdPartyExtension(error)) {
    return false;
  }
  
  return true; // Only sovereign fatal errors are reported
};
