'use client';

/**
 * @file src/hooks/use-merit-pulse.ts
 * @description SOVEREIGN BRIDGE ENGINE [SC-408]
 * Document-based Pulse Monitoring (Sovereign Document Lock).
 * Protocol 16: Sterilized. Protocol 88: Resource Protected.
 */

/**
 * Hook to monitor the merit calculation pulse based on document status.
 * @param reviewStatus The status of the review from the booking document.
 */
export function useMeritPulse(reviewStatus?: string) {
  // --- [SC-408] Document Lock Logic ---
  // The pulse is active only when the document is explicitly marked as 'Processing'
  return reviewStatus === 'Processing';
}
