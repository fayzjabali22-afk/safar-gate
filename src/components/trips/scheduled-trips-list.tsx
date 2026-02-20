'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { AlertTriangle, Loader2, Ghost } from 'lucide-react';
import { ScheduledTripCard } from '@/components/scheduled-trip-card';
import { useScheduledTrips } from '@/hooks/use-scheduled-trips';

/**
 * @file src/components/trips/scheduled-trips-list.tsx
 * @description THE FIELD COMMANDER [SC-418]
 * Controls the flow between Sovereign Hooks and Dumb UI Cards.
 * Implements Protocol 20 (Local Error Immunity).
 */
export function ScheduledTripsList() {
  const t = useTranslations('trip');
  const { trips, isLoading, error, bookTrip } = useScheduledTrips();

  // 1. [Protocol 20] Immune System: Handle failures gracefully
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-destructive bg-destructive/10 rounded-3xl border border-destructive/20 animate-in fade-in">
        <AlertTriangle className="w-10 h-10 mb-3 opacity-80" />
        <p className="font-bold text-sm text-center">عذراً، تعذر رصد الرحلات حالياً. جاري محاولة إعادة الاتصال...</p>
      </div>
    );
  }

  // 2. Sovereign Loading (Anti-CLS)
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 gap-3 opacity-50">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="text-xs font-bold tracking-widest text-primary uppercase">جاري مسح الرادار...</span>
      </div>
    );
  }

  // 3. Operational Rendering
  return (
    <div className="space-y-4 w-full animate-in slide-in-from-bottom-4 duration-500">
      {trips.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center bg-card/30 rounded-[2.5rem] border-2 border-dashed border-primary/10">
          <Ghost className="h-12 w-12 text-muted-foreground opacity-20 mb-4" />
          <h3 className="font-bold text-lg">لا توجد رحلات مجدولة حالياً</h3>
          <p className="text-sm text-muted-foreground">جرب تغيير فلاتر البحث أو ابحث لاحقاً.</p>
        </div>
      ) : (
        trips.map((trip) => (
          <ScheduledTripCard
            key={trip.id}
            trip={trip}
            carrierData={trip.carrierData}
            onBookNow={(selectedTrip) => bookTrip(selectedTrip.id)}
            onShowTrust={(carrierId) => {
                // Future implementation for trust sheet
                console.log('Opening Trust Sheet for:', carrierId);
            }}
            context="dashboard"
          />
        ))
      )}
    </div>
  );
}
