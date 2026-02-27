'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFlowStore } from '@/store/use-flow-store';
import { ROUTES } from '@/lib/routes';
import { useToast } from '@/hooks/use-toast';

/**
 * @file src/hooks/use-flow-guard.ts
 * @description THE FLOW GATEKEEPER [SC-457]
 * Enforces sequential operation flows. Redirects to start if context is missing.
 * Prevents "jump-to-step" violations.
 */

export function useFlowGuard(flowType: 'booking' | 'offer', fallbackRoute: string = ROUTES.DASHBOARD) {
  const router = useRouter();
  const { toast } = useToast();
  const { activeBookingTripId, activeOfferTripId } = useFlowStore();

  useEffect(() => {
    const isBookingInvalid = flowType === 'booking' && !activeBookingTripId;
    const isOfferInvalid = flowType === 'offer' && !activeOfferTripId;

    if (isBookingInvalid || isOfferInvalid) {
      toast({
        variant: 'destructive',
        title: 'انقطاع في سياق العملية',
        description: 'يرجى البدء من جديد لضمان سلامة البيانات.',
      });
      router.replace(fallbackRoute);
    }
  }, [flowType, activeBookingTripId, activeOfferTripId, router, fallbackRoute, toast]);

  return {
    isValid: flowType === 'booking' ? !!activeBookingTripId : !!activeOfferTripId
  };
}
