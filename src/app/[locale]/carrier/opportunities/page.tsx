'use client';

import { useMemo, useState, useEffect } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  DollarSign, 
  AlertCircle,
  Navigation,
  Clock,
  ShieldAlert
} from 'lucide-react';
import { OfferDialog } from '@/components/carrier/offer-dialog';
import { useUserProfile } from '@/hooks/use-user-profile';
import { useOfferDialog } from '@/hooks/use-offer-dialog';
import { getCityName } from '@/lib/constants';
import { RequestCard } from '@/components/carrier/request-card';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { useCarrierSubscription } from '@/hooks/use-carrier-subscription';

/**
 * @file src/app/[locale]/carrier/opportunities/page.tsx
 * @description THE REINFORCED MARKET (DIAMOND STERILIZED - SC-903)
 * [SC-903]: Eradicated integration ghosts and commented-out bloat.
 * Protocol 16: Sterilized. Protocol 88: Zero-Waste.
 */
export default function OpportunitiesPage() {
  const t = useTranslations('opportunities');
  const locale = useLocale();
  const { user } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { profile, isEngaged, engagementType, activeEngagement, isLoading: isLoadingProfile } = useUserProfile();

  const { isMarketActive, marketRule, status: subStatus } = useCarrierSubscription(profile);

  const [sessionNowISO, setSessionNowISO] = useState<string | null>(null);

  useEffect(() => {
    setSessionNowISO(new Date().toISOString());
  }, []);

  const activeTrip = (isEngaged && engagementType === 'ACTIVE_TRIP') ? activeEngagement?.data as Trip : null;

  // [PROTOCOL 88]: Tracking carrier's own planned trips to avoid scheduling conflicts
  const carrierPlannedTripsQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return query(
      collection(firestore, 'trips'),
      where('carrierId', '==', user.uid),
      where('status', '==', 'Planned')
    );
  }, [firestore, user?.uid]);
  const { data: carrierPlannedTrips } = useCollection<Trip>(carrierPlannedTripsQuery);

  const {
    selectedTrip,
    isDialogOpen,
    priceSuggestion,
    isSuggestingPrice,
    openOfferDialog,
    setIsDialogOpen,
    handleSuggestPrice,
    handleSendOffer,
  } = useOfferDialog();

  const opportunitiesQuery = useMemoFirebase(() => {
    if (!firestore || !user || !profile || !sessionNowISO || !isMarketActive) return null;

    const constraints: any[] = [
      where('status', '==', 'Awaiting-Offers'),
      where('departureDate', '>=', sessionNowISO), 
      orderBy('departureDate', 'asc'),
      limit(50)
    ];

    // [GEOLOCK]: If busy, only show returns. If activeTrip exists, the UI reflects this priority.
    return query(collection(firestore, 'trips'), ...constraints);
  }, [firestore, user, profile, sessionNowISO, isMarketActive]);

  const { data: rawOpportunities, isLoading: isFetching } = useCollection<Trip>(opportunitiesQuery);

  const myCategory = (profile as any)?.vehicleCategory || 'small';

  const opportunities = useMemo(() => {
    if (!rawOpportunities || !user) return [];

    return rawOpportunities.filter(opportunity => {
      // 1. Basic Eligibility Shield
      const basicPass = opportunity.userId !== user.uid &&
        (opportunity.passengers === undefined || opportunity.passengers <= (profile?.vehicleCapacity || 4)) &&
        (!opportunity.preferredVehicle || opportunity.preferredVehicle === 'any' || opportunity.preferredVehicle === myCategory);

      if (!basicPass) return false;

      // 2. Conflict Shield: Prevent overbooking the same time slot
      if (carrierPlannedTrips && carrierPlannedTrips.length > 0) {
          const oppStart = new Date(opportunity.departureDate).getTime();
          const oppEnd = oppStart + ((opportunity.estimatedDurationHours || 3) * 3600000);
          const BUFFER_MS = 45 * 60000;

          const hasConflict = carrierPlannedTrips.some(planned => {
              if (planned.id === opportunity.id) return false;
              const pStart = new Date(planned.departureDate).getTime();
              const pEnd = pStart + ((planned.estimatedDurationHours || 3) * 3600000);
              return (oppStart < (pEnd + BUFFER_MS)) && ((oppEnd + BUFFER_MS) > pStart);
          });

          if (hasConflict) return false;
      }

      // 3. Return Trip Logic: If busy, only show trips starting from destination
      if (activeTrip && opportunity.origin !== activeTrip.destination) {
          return false;
      }

      return true;
    });
  }, [rawOpportunities, user, profile, myCategory, carrierPlannedTrips, activeTrip]);

  if (isLoadingProfile || isFetching || !sessionNowISO || subStatus === 'loading') {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-24 w-full rounded-lg" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-48 w-full rounded-lg" />
            <Skeleton className="h-48 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  if (!isMarketActive) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 space-y-6 bg-card rounded-2xl border border-destructive/20">
          <ShieldAlert className="h-24 w-24 text-destructive animate-pulse" />
          <h2 className="text-3xl font-black">السوق مغلق للصيانة</h2>
          <p className="text-muted-foreground font-bold">يتم حالياً تحديث موازين قطاع {marketRule?.countryName}.</p>
          <Button variant="outline" onClick={() => router.push('/carrier')}>العودة للقيادة</Button>
      </div>
    );
  }

  if (profile?.isPartial) {
      return (
          <div className="flex flex-col items-center justify-center min-h-[60vh] p-4 text-center space-y-4">
              <AlertCircle className="h-12 w-12 text-yellow-600" />
              <h2 className="text-xl font-bold">{t('incompleteProfileTitle')}</h2>
              <Button onClick={() => router.push('/carrier/profile')}>{t('completeProfileButton')}</Button>
          </div>
      );
  }

  return (
    <div className="container mx-auto p-4 space-y-6 pb-24" dir="rtl">
      {activeTrip && (
          <div className="bg-blue-600 text-white rounded-2xl p-4 flex items-center gap-4 animate-in slide-in-from-top-4 shadow-lg">
              <Navigation className="h-6 w-6 animate-pulse" />
              <div>
                  <h3 className="font-black text-sm">وضعية رحلة العودة نشطة</h3>
                  <p className="text-[10px] opacity-90">نعرض لك الآن فقط الطلبات المنطلقة من {getCityName(activeTrip.destination, locale)}.</p>
              </div>
          </div>
      )}

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black flex items-center gap-2">
            <DollarSign className="h-6 w-6 text-primary" />
            {t('opportunitiesMarketTitle')}
        </h1>
        <Badge variant="outline" className="font-mono text-[10px]">{opportunities.length} فرصة</Badge>
      </div>

      {opportunities.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {opportunities.map((trip) => (
            <RequestCard key={trip.id} tripRequest={trip} onOffer={() => openOfferDialog(trip)} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center opacity-40 border-2 border-dashed rounded-[2.5rem]">
          <Clock className="h-12 w-12 mb-4" />
          <h3 className="font-bold">لا توجد فرص مطابقة حالياً</h3>
          <p className="text-xs">سيقوم الرادار بتنبيهك فور وصول طلبات جديدة.</p>
        </div>
      )}

      {selectedTrip && (
        <OfferDialog
            isOpen={isDialogOpen}
            onOpenChange={setIsDialogOpen}
            trip={selectedTrip}
            suggestion={priceSuggestion}
            isSuggestingPrice={isSuggestingPrice}
            onSuggestPrice={handleSuggestPrice}
            onSendOffer={handleSendOffer}
        />
      )}
    </div>
  );
}
