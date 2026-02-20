'use client';

/**
 * @file src/hooks/use-merit-pulse.ts
 * @description SOVEREIGN BRIDGE ENGINE [SC-407]
 * Centralized logic for managing the Optimistic UI Pulse between components.
 * Protocol 16: Sterilized. Protocol 88: Resource Protected.
 */

import { useState, useEffect, useCallback } from 'react';

const PULSE_START = 'safar_pulse_started';
const PULSE_END = 'safar_pulse_ended';
const getPulseKey = (id: string) => `safar_pulse_v1_${id}`;

/**
 * Hook to monitor the merit calculation pulse.
 * @param carrierId The ID of the carrier to monitor.
 * @param liveCount The current live rating count from the cloud.
 */
export function useMeritPulse(carrierId: string | undefined, liveCount: number = 0) {
  const [isCalculating, setIsCalculating] = useState(false);

  const sync = useCallback(() => {
    if (!carrierId) return;
    const initialCountStr = sessionStorage.getItem(getPulseKey(carrierId));
    
    if (!initialCountStr) {
      setIsCalculating(false);
      return;
    }

    const initialCount = parseInt(initialCountStr, 10);
    
    // Closed-Loop Comparison (SC-405)
    if (liveCount > initialCount) {
      sessionStorage.removeItem(getPulseKey(carrierId));
      setIsCalculating(false);
      window.dispatchEvent(new Event(PULSE_END));
    } else {
      setIsCalculating(true);
    }
  }, [carrierId, liveCount]);

  useEffect(() => {
    sync();
    window.addEventListener(PULSE_START, sync);
    window.addEventListener(PULSE_END, sync);
    return () => {
      window.removeEventListener(PULSE_START, sync);
      window.removeEventListener(PULSE_END, sync);
    };
  }, [sync]);

  return isCalculating;
}

/**
 * Triggers the calculation pulse.
 * @param carrierId The ID of the carrier.
 * @param currentCount The count of ratings before the new one is added.
 */
export const triggerMeritPulse = (carrierId: string, currentCount: number) => {
  sessionStorage.setItem(getPulseKey(carrierId), String(currentCount));
  window.dispatchEvent(new Event(PULSE_START));
  
  // Sovereign Watchdog (Safety Timeout)
  setTimeout(() => {
    if (sessionStorage.getItem(getPulseKey(carrierId))) {
      sessionStorage.removeItem(getPulseKey(carrierId));
      window.dispatchEvent(new Event(PULSE_END));
    }
  }, 10000); 
};
