'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

/**
 * @file src/store/use-flow-store.ts
 * @description THE ARTERIAL MEMORY [SC-457]
 * Centralized state management using Zustand with Persistence.
 * Ensures complex operation context survives page refreshes and navigation.
 * Protocol 88: Minimal memory footprint.
 */

interface FlowState {
  // 1. Traveler Booking Context
  activeBookingTripId: string | null;
  bookingSteps: {
    detailsCompleted: boolean;
    paymentPending: boolean;
  };
  
  // 2. Carrier Offer Context
  activeOfferTripId: string | null;
  lastOfferDraft: any | null;

  // 3. Global Operation Locks
  isOperationInProgress: boolean;

  // Actions
  setBookingContext: (tripId: string | null) => void;
  setBookingStepStatus: (step: 'details' | 'payment', status: boolean) => void;
  setOfferContext: (tripId: string | null, draft?: any) => void;
  setOperationLock: (status: boolean) => void;
  clearAllFlows: () => void;
}

export const useFlowStore = create<FlowState>()(
  persist(
    (set) => ({
      activeBookingTripId: null,
      bookingSteps: {
        detailsCompleted: false,
        paymentPending: false,
      },
      activeOfferTripId: null,
      lastOfferDraft: null,
      isOperationInProgress: false,

      setBookingContext: (tripId) => set({ 
        activeBookingTripId: tripId,
        bookingSteps: { detailsCompleted: false, paymentPending: false } 
      }),

      setBookingStepStatus: (step, status) => set((state) => ({
        bookingSteps: {
          ...state.bookingSteps,
          [step === 'details' ? 'detailsCompleted' : 'paymentPending']: status
        }
      })),

      setOfferContext: (tripId, draft) => set({ 
        activeOfferTripId: tripId, 
        lastOfferDraft: draft || null 
      }),

      setOperationLock: (status) => set({ isOperationInProgress: status }),

      clearAllFlows: () => set({ 
        activeBookingTripId: null, 
        activeOfferTripId: null, 
        lastOfferDraft: null,
        bookingSteps: { detailsCompleted: false, paymentPending: false }
      }),
    }),
    {
      name: 'safar-gate-arterial-memory',
      storage: createJSONStorage(() => sessionStorage), // Survival across refresh, cleanup on tab close
    }
  )
);
