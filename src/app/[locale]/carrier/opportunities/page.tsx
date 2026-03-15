// 'use client';

// import { useMemo, useState, useEffect } from 'react';
// import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
// import { collection, query, where, orderBy, limit } from 'firebase/firestore';
// import type { Trip } from '@/lib/data';
// import { Button } from '@/components/ui/button';
// import { Skeleton } from '@/components/ui/skeleton';
// import { 
//   DollarSign, 
//   AlertCircle,
//   Navigation,
//   Clock,
//   ShieldAlert
// } from 'lucide-react';
// import { OfferDialog } from '@/components/carrier/offer-dialog';
// import { useUserProfile } from '@/hooks/use-user-profile';
// import { useOfferDialog } from '@/hooks/use-offer-dialog';
// import { getCityName } from '@/lib/constants';
// import { RequestCard } from '@/components/carrier/request-card';
// import { useRouter } from 'next/navigation';
// import { useTranslations, useLocale } from 'next-intl';
// import { useCarrierSubscription } from '@/hooks/use-carrier-subscription';

// /**
//  * @file src/app/[locale]/carrier/opportunities/page.tsx
//  * @description THE REINFORCED MARKET (DIAMOND STERILIZED - SC-806 V5.8)
//  * [SC-806 V5.8]: Sterilized Time Core to prevent Hydration errors and drift.
//  */
// export default function OpportunitiesPage() {
//   const t = useTranslations('opportunities');
//   const locale = useLocale();
//   const { user } = useUser();
//   const firestore = useFirestore();
//   const router = useRouter();
//   const { profile, isEngaged, engagementType, activeEngagement, isLoading: isLoadingProfile } = useUserProfile();

//   const { isMarketActive, marketRule, status: subStatus } = useCarrierSubscription(profile);

//   // [SC-806 V5.8] Time Core Sterilization: Defer 'now' to effect
//   const [sessionNowISO, setSessionNowISO] = useState<string | null>(null);

//   useEffect(() => {
//     setSessionNowISO(new Date().toISOString());
//   }, []);

//   const activeTrip = (isEngaged && engagementType === 'ACTIVE_TRIP') ? activeEngagement?.data as Trip : null;

//   const carrierPlannedTripsQuery = useMemoFirebase(() => {
//     if (!firestore || !user?.uid) return null;
//     return query(
//       collection(firestore, 'trips'),
//       where('carrierId', '==', user.uid),
//       where('status', '==', 'Planned')
//     );
//   }, [firestore, user?.uid]);
//   const { data: carrierPlannedTrips } = useCollection<Trip>(carrierPlannedTripsQuery);

//   const {
//     selectedTrip,
//     isDialogOpen,
//     priceSuggestion,
//     isSuggestingPrice,
//     openOfferDialog,
//     setIsDialogOpen,
//     handleSuggestPrice,
//     handleSendOffer,
//   } = useOfferDialog();

//   const opportunitiesQuery = useMemoFirebase(() => {
//     if (!firestore || !user || !profile || !profile.vehicleCapacity || !sessionNowISO || !isMarketActive) return null;

//     const constraints: any[] = [
//       where('status', '==', 'Awaiting-Offers'),
//       where('departureDate', '>=', sessionNowISO), 
//       orderBy('departureDate', 'asc'),
//       limit(50)
//     ];

//     if (activeTrip) {
//        constraints.push(where('origin', '==', activeTrip.destination));
//     }

//     return query(collection(firestore, 'trips'), ...constraints);
//   }, [firestore, user, profile, activeTrip, sessionNowISO, isMarketActive]);

//   const { data: rawOpportunities, isLoading: isFetching } = useCollection<Trip>(opportunitiesQuery);

//   const myCategory = (profile as any)?.vehicleCategory || 'small';

//   const opportunities = useMemo(() => {
//     if (!rawOpportunities || !user) return [];

//     return rawOpportunities.filter(opportunity => {
//       const basicPass = opportunity.userId !== user.uid &&
//         (opportunity.passengers === undefined || opportunity.passengers <= (profile?.vehicleCapacity || 4)) &&
//         (!opportunity.preferredVehicle || opportunity.preferredVehicle === 'any' || opportunity.preferredVehicle === myCategory);

//       if (!basicPass) return false;

//       if (carrierPlannedTrips && carrierPlannedTrips.length > 0) {
//           const oppStart = new Date(opportunity.departureDate).getTime();
//           const oppEnd = oppStart + ((opportunity.estimatedDurationHours || 3) * 3600000);
//           const BUFFER_MS = 45 * 60000;

//           const hasConflict = carrierPlannedTrips.some(planned => {
//               if (planned.id === opportunity.id) return false;
//               const pStart = new Date(planned.departureDate).getTime();
//               const pEnd = pStart + ((planned.estimatedDurationHours || 3) * 3600000);
//               return (oppStart < (pEnd + BUFFER_MS)) && ((oppEnd + BUFFER_MS) > pStart);
//           });

//           if (hasConflict) return false;
//       }

//       return true;
//     });
//   }, [rawOpportunities, user, profile, myCategory, carrierPlannedTrips]);

//   if (isLoadingProfile || isFetching || !sessionNowISO || subStatus === 'loading') {
//     return (
//       <div className="space-y-4 p-4">
//         <Skeleton className="h-24 w-full rounded-lg" />
//         <Skeleton className="h-48 w-full rounded-lg" />
//       </div>
//     );
//   }

//   if (!isMarketActive) {
//     return (
//       <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 space-y-6 animate-in fade-in zoom-in duration-700 bg-card rounded-2xl border border-destructive/20 mx-4">
//           <div className="p-6 bg-destructive/10 rounded-full border border-destructive/20">
//               <ShieldAlert className="h-24 w-24 text-destructive animate-pulse" />
//           </div>
//           <div>
//               <h2 className="text-3xl font-black text-foreground mb-3">السوق متوقف مؤقتاً</h2>
//               <p className="text-muted-foreground font-bold max-w-md mx-auto leading-relaxed">
//                   عذراً كابتن، تم تعليق عمليات "سوق الفرص" في قطاع <strong>{marketRule?.countryName || 'الحالي'}</strong> لإجراء تحديثات سيادية على موازين المنطقة. سنعود قريباً.
//               </p>
//           </div>
//           <Button variant="outline" onClick={() => router.push('/carrier')}>العودة للقيادة</Button>
//       </div>
//     );
//   }

//   if (!profile) return null;

//   if (profile.isPartial) {
//       return (
//           <div className="flex flex-col items-center justify-center min-h-[60vh] p-4 text-center space-y-4">
//               <div className="bg-yellow-100 p-4 rounded-full"><AlertCircle className="h-12 w-12 text-yellow-600" /></div>
//               <h2 className="text-xl font-bold text-foreground">{t('incompleteProfileTitle')}</h2>
//               <p className="text-muted-foreground max-w-xs">{t('incompleteProfileDescription')}</p>
//               <Button onClick={() => router.push('/carrier/profile')}>{t('completeProfileButton')}</Button>
//           </div>
//       );
//   }

//   return (
//     <div className="container mx-auto p-4 space-y-4 pb-24">

//       {activeTrip && (
//           <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3 animate-in slide-in-from-top-2">
//               <Navigation className="h-5 w-5 text-blue-600 mt-1 shrink-0" />
//               <div>
//                   <h3 className="font-bold text-blue-800">{t('activeTripModeTitle')}</h3>
//                   <p className="text-sm text-blue-600">
//                       {t.rich('activeTripModeDescription', { city: getCityName(activeTrip.destination, locale) })}
//                   </p>
//               </div>
//           </div>
//       )}

//       <div className="flex items-center justify-between">
//         <div>
//             <h1 className="text-2xl font-bold flex items-center gap-2">
//                 <DollarSign className="h-6 w-6 text-primary" />
//                 {t('opportunitiesMarketTitle')}
//             </h1>
//             <p className="text-xs text-muted-foreground">
//                 {carrierPlannedTrips && carrierPlannedTrips.length > 0 
//                   ? "يتم تصفية العروض المتاحة لتناسب جدول رحلاتك المباشرة."
//                   : "جميع طلبات الركاب المتاحة في السوق."}
//             </p>
//         </div>
//       </div>

//       {opportunities && opportunities.length > 0 ? (
//         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
//           {opportunities.map((trip) => (
//             <RequestCard key={trip.id} tripRequest={trip} onOffer={() => openOfferDialog(trip)} />
//           ))}
//         </div>
//       ) : (
//         <div className="flex flex-col items-center justify-center min-h-[40vh] text-center space-y-4 border-2 border-dashed rounded-lg">
//           <div className="bg-muted p-4 rounded-full">
//             {carrierPlannedTrips && carrierPlannedTrips.length > 0 ? <Clock className="h-8 w-8 text-muted-foreground" /> : <DollarSign className="h-8 w-8 text-muted-foreground" />}
//           </div>
//           <h3 className="text-lg font-semibold">{t('noOpportunitiesTitle')}</h3>
//           <p className="text-sm text-muted-foreground max-w-xs">
//             {carrierPlannedTrips && carrierPlannedTrips.length > 0 
//               ? "يبدو أن كافة الطلبات الحالية تتعارض مع مواعيد رحلاتك القائمة."
//               : t('noOpportunitiesDescription')}
//           </p>
//         </div>
//       )}

//       {selectedTrip && (
//         <OfferDialog
//             isOpen={isDialogOpen}
//             onOpenChange={setIsDialogOpen}
//             trip={selectedTrip}
//             suggestion={priceSuggestion}
//             isSuggestingPrice={isSuggestingPrice}
//             onSuggestPrice={handleSuggestPrice}
//             onSendOffer={handleSendOffer}
//         />
//       )}
//     </div>
//   );
// }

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
 * @description THE REINFORCED MARKET (DIAMOND STERILIZED - SC-806 V5.8)
 * [SC-806 V5.8]: Sterilized Time Core to prevent Hydration errors and drift.
 */
export default function OpportunitiesPage() {
  const t = useTranslations('opportunities');
  const locale = useLocale();
  const { user } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { profile, isEngaged, engagementType, activeEngagement, isLoading: isLoadingProfile } = useUserProfile();

  const { isMarketActive, marketRule, status: subStatus } = useCarrierSubscription(profile);

  // [SC-806 V5.8] Time Core Sterilization: Defer 'now' to effect
  const [sessionNowISO, setSessionNowISO] = useState<string | null>(null);

  useEffect(() => {
    setSessionNowISO(new Date().toISOString());
  }, []);

  const activeTrip = (isEngaged && engagementType === 'ACTIVE_TRIP') ? activeEngagement?.data as Trip : null;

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

    return query(collection(firestore, 'trips'), ...constraints);
  }, [firestore, user, profile, sessionNowISO, isMarketActive]);

  const { data: rawOpportunities, isLoading: isFetching } = useCollection<Trip>(opportunitiesQuery);// واحد

  const myCategory = (profile as any)?.vehicleCategory || 'small';

  const opportunities = useMemo(() => { //two
    if (!rawOpportunities || !user) return [];

    return rawOpportunities.filter(opportunity => {
      const basicPass = opportunity.userId !== user.uid &&
        (opportunity.passengers === undefined || opportunity.passengers <= (profile?.vehicleCapacity || 4)) &&
        (!opportunity.preferredVehicle || opportunity.preferredVehicle === 'any' || opportunity.preferredVehicle === myCategory);

      if (!basicPass) return false;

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

      return true;
    });
  }, [rawOpportunities, user, profile, myCategory, carrierPlannedTrips]);

  if (isLoadingProfile || isFetching || !sessionNowISO || subStatus === 'loading') {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
    );
  }

  if (!isMarketActive) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 space-y-6 animate-in fade-in zoom-in duration-700 bg-card rounded-2xl border border-destructive/20 mx-4">
        <div className="p-6 bg-destructive/10 rounded-full border border-destructive/20">
          <ShieldAlert className="h-24 w-24 text-destructive animate-pulse" />
        </div>
        <div>
          <h2 className="text-3xl font-black text-foreground mb-3">السوق متوقف مؤقتاً</h2>
          <p className="text-muted-foreground font-bold max-w-md mx-auto leading-relaxed">
            عذراً كابتن، تم تعليق عمليات "سوق الفرص" في قطاع <strong>{marketRule?.countryName || 'الحالي'}</strong> لإجراء تحديثات سيادية على موازين المنطقة. سنعود قريباً.
          </p>
        </div>
        <Button variant="outline" onClick={() => router.push('/carrier')}>العودة للقيادة</Button>
      </div>
    );
  }

  if (!profile) return null;

  if (profile.isPartial) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-4 text-center space-y-4">
        <div className="bg-yellow-100 p-4 rounded-full"><AlertCircle className="h-12 w-12 text-yellow-600 " /></div>
        <h2 className="text-xl font-bold text-foreground">{t('incompleteProfileTitle')}</h2>
        <p className="text-muted-foreground max-w-xs">{t('incompleteProfileDescription')}</p>
        <Button onClick={() => router.push('/carrier/profile')}>{t('completeProfileButton')}</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 space-y-4 pb-24">

      {activeTrip && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3 animate-in slide-in-from-top-2">
          <Navigation className="h-5 w-5 text-blue-600 mt-1 shrink-0" />
          <div>
            <h3 className="font-bold text-blue-800">{t('activeTripModeTitle')}</h3>
            <p className="text-sm text-blue-600">
              {t.rich('activeTripModeDescription', { city: getCityName(activeTrip.destination, locale) })}
            </p>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <DollarSign className="h-6 w-6 text-primary" />
            {t('opportunitiesMarketTitle')}
          </h1>
          <p className="text-xs text-muted-foreground ">
            {carrierPlannedTrips && carrierPlannedTrips.length > 0
              ? "يتم تصفية العروض المتاحة لتناسب جدول رحلاتك المباشرة."
              : "جميع طلبات الركاب المتاحة في السوق."}
          </p>
        </div>
      </div>
      {/* okkkkka */}
      {opportunities && opportunities.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 bg-blue-700">
          {opportunities.map((trip) => (
            <RequestCard key={trip.id} tripRequest={trip} onOffer={() => openOfferDialog(trip)} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center space-y-4 border-2 border-dashed rounded-lg">
          <div className="bg-muted p-4 rounded-full">
            {carrierPlannedTrips && carrierPlannedTrips.length > 0 ? <Clock className="h-8 w-8 text-muted-foreground" /> : <DollarSign className="h-8 w-8 text-muted-foreground" />}
          </div>
          <h3 className="text-lg font-semibold">{t('noOpportunitiesTitle')}</h3>
          <p className="text-sm text-muted-foreground max-w-xs">
            {carrierPlannedTrips && carrierPlannedTrips.length > 0
              ? "يبدو أن كافة الطلبات الحالية تتعارض مع مواعيد رحلاتك القائمة."
              : t('noOpportunitiesDescription')}
          </p>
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