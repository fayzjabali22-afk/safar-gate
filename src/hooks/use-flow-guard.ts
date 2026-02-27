'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useFlowStore } from '@/store/use-flow-store';
import { ROUTES } from '@/lib/routes';
import { useToast } from '@/hooks/use-toast';

/**
 * @file src/hooks/use-flow-guard.ts
 * @description THE FLOW GATEKEEPER [STERILIZED SC-458]
 * Protocol 16: Sterilized logic patterns for maximum performance.
 * Enforces sequential operation flows and protects context integrity.
 */

export function useFlowGuard(flowType: 'booking' | 'offer', fallbackRoute: string = ROUTES.DASHBOARD) {
  const router = useRouter();
  const { toast } = useToast();
  const { activeBookingTripId, activeOfferTripId } = useFlowStore();

  useEffect(() => {
    const isInvalid = (flowType === 'booking' && !activeBookingTripId) || 
                     (flowType === 'offer' && !activeOfferTripId);

    if (isInvalid) {
      toast({
        variant: 'destructive',
        title: 'انقطاع في سياق العملية',
        description: 'يرجى البدء من جديد لضمان سلامة البيانات السيادية.',
      });
      router.replace(fallbackRoute);
    }
  }, [flowType, activeBookingTripId, activeOfferTripId, router, fallbackRoute, toast]);

  return {
    isValid: flowType === 'booking' ? !!activeBookingTripId : !!activeOfferTripId
  };
}
