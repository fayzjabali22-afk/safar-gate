import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * [SC-533] Sovereign Haptic Feedback (Native Simulation)
 * [SC-542-FIX] Injected: Refractory period to prevent haptic storms and resource waste.
 * Ensures physical feedback only triggers once every 100ms.
 */
let lastHapticTime = 0;

export const triggerHaptic = (type: 'light' | 'heavy' = 'light') => {
  if (typeof window !== 'undefined' && window.navigator && window.navigator.vibrate) {
    const now = Date.now();
    // Protocol 88: Prevent excessive hardware usage (Haptic Storm Protection)
    if (now - lastHapticTime < 100) return;
    
    lastHapticTime = now;
    window.navigator.vibrate(type === 'heavy' ? [50, 50, 50] : 50);
  }
};
