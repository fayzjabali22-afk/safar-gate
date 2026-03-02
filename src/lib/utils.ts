import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * [SC-533] Sovereign Haptic Feedback (Native Simulation)
 * Provides physical feedback for critical user interactions.
 * Linked to Optimistic UI to prevent multiple submissions (Protocol 88).
 */
export const triggerHaptic = (type: 'light' | 'heavy' = 'light') => {
  if (typeof window !== 'undefined' && window.navigator && window.navigator.vibrate) {
    // Light pulse for navigation/confirmation, pattern for destructive actions
    window.navigator.vibrate(type === 'heavy' ? [50, 50, 50] : 50);
  }
};
