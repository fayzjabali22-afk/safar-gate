'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

/**
 * @file src/store/use-flow-store.ts
 * @description THE ARTERIAL MEMORY [STERILIZED SC-458]
 * Centralized atomic state management with Persistence.
 * Protocol 16: Eradicated dead variables and spaghetti logic.
 * Protocol 88: Resource efficient storage via sessionStorage.
 */

interface FlowState {
  activeBookingTripId: string | null;
  activeOfferTripId: string | null;
  lastOfferDraft: any | null;
  isOperationInProgress: boolean;

  // Sovereign Setters
  setBookingContext: (tripId: string | null) => void;
  setOfferContext: (tripId: string | null, draft?: any) => void;
  setOperationLock: (status: boolean) => void;
  clearAllFlows: () => void;
}

export const useFlowStore = create<FlowState>()(
  persist(
    (set) => ({
      activeBookingTripId: null,
      activeOfferTripId: null,
      lastOfferDraft: null,
      isOperationInProgress: false,

      setBookingContext: (tripId) => set({ activeBookingTripId: tripId }),

      setOfferContext: (tripId, draft) => set({ 
        activeOfferTripId: tripId, 
        lastOfferDraft: draft || null 
      }),

      setOperationLock: (status) => set({ isOperationInProgress: status }),

      clearAllFlows: () => set({ 
        activeBookingTripId: null, 
        activeOfferTripId: null, 
        lastOfferDraft: null,
        isOperationInProgress: false
      }),
    }),
    {
      name: 'safar-gate-arterial-memory',
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);
