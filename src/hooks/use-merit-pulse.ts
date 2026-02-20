'use client';

/**
 * @file src/hooks/use-merit-pulse.ts
 * @description SOVEREIGN BRIDGE ENGINE [STERILIZED SC-408]
 * Document-Lock Synchronization (Zero-Storage, Zero-Listener).
 * Protocol 16: Sterilized. No redundant checks or side effects.
 */

/**
 * Hook to monitor the merit calculation pulse based on document status.
 * @param reviewStatus The status of the review from the booking document.
 */
export function useMeritPulse(reviewStatus?: string) {
  // --- [SC-408] Sovereign Document Lock Logic ---
  // Pure functional mapping: Only 'Processing' triggers the visual pulse.
  // This state is persisted in Firestore, surviving cache clears and page reloads.
  return reviewStatus === 'Processing';
}
