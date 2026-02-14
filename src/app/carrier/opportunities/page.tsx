'use client';

// [SC-143-R] Imports restored for manual fetch logic
import { useMemo, useState, useCallback, useEffect } from 'react';
import { useUser, useFirestore, useDoc } from '@/firebase';
// [SC-143-R] Swapped from useCollection to getDocs
import { collection, query, where, orderBy, limit, doc, getDocs } from 'firebase/firestore'; 
import type { Trip, UserProfile } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  DollarSign, 
  AlertCircle,
  Navigation,
  Ban,
  RefreshCw, // [SC-143-R] Import for refresh button
  Loader2    // [SC-143-R] Import for loading spinner
} from 'lucide-react';
import { OfferDialog } from '@/components/carrier/offer-dialog';
import { useUserProfile } from '@/hooks/use-user-profile';
import { useOfferDialog } from '@/hooks/use-offer-dialog';
import { getCityName } from '@/lib/constants';
import { RequestCard } from '@/components/carrier/request-card';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast'; // [SC-143-R] Import toast for error handling


export default function OpportunitiesPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const router = useRouter(); 
  const { profile, isLoading: isLoadingProfile } = useUserProfile();
  const { toast } = useToast();
  
  // SC-056: Carrier Active Trip Monitor
  const activeTripRef = useMemo(() => {
      if (!firestore || !profile?.currentActiveTripId) return null;
      return doc(firestore, 'trips', profile.currentActiveTripId);
  }, [firestore, profile?.currentActiveTripId]);

  const { data: activeTrip } = useDoc<Trip>(activeTripRef);

  // [SC-090] Unified Offer Dialog Logic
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

  // The smart query logic remains the same
  const opportunitiesQuery = useMemo(() => {
    if (!firestore || !user || !profile || !profile.vehicleCapacity) return null;
    const myCategory = (profile as any).vehicleCategory || 'small';
    const constraints: any[] = [
      where('status', '==', 'Awaiting-Offers'),
      where('departureDate', '>=', new Date().toISOString()),
      where('passengers', '<=', profile.vehicleCapacity),
      where('preferredVehicle', 'in', ['any', myCategory]),
      orderBy('departureDate', 'asc'),
      limit(50)
    ];
    if (profile.currentActiveTripId && activeTrip) {
       constraints.push(where('origin', '==', activeTrip.destination));
    } else if (profile.jurisdiction?.origin) {
       constraints.push(where('origin', 'in', [profile.jurisdiction.origin, profile.jurisdiction.destination]));
    } else {
       constraints.push(where('requestType', '==', 'General'));
    }
    return query(collection(firestore, 'trips'), ...constraints);
  }, [firestore, user, profile, activeTrip]);

  // --- [SC-143-R] RESTORATION LOGIC START ---
  const [opportunities, setOpportunities] = useState<Trip[]>([]);
  const [isFetching, setIsFetching] = useState(true);

  const fetchOpportunities = useCallback(async () => {
      if (!opportunitiesQuery || !user) return;
      setIsFetching(true);
      try {
          const querySnapshot = await getDocs(opportunitiesQuery);
          const fetchedTrips = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Trip));
          // Filter out user's own trip requests client-side
          const filteredTrips = fetchedTrips.filter(trip => trip.userId !== user.uid);
          setOpportunities(filteredTrips);
      } catch (error) {
          console.error("Failed to fetch opportunities:", error);
          toast({ variant: "destructive", title: "فشل تحديث السوق" });
      } finally {
          setIsFetching(false);
      }
  }, [opportunitiesQuery, user, toast]);

  useEffect(() => {
      if(opportunitiesQuery) {
        fetchOpportunities();
      }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opportunitiesQuery]); 
  // --- [SC-143-R] RESTORATION LOGIC END ---

  const hasActiveTrip = !!profile?.currentActiveTripId;

  // The overall loading state now depends on the profile and the initial fetch
  const isLoading = isLoadingProfile || isFetching;

  if (isLoading && opportunities.length === 0) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
    );
  }

  if (!profile) return null;

  if (profile.isPartial) {
      return (
          <div className="flex flex-col items-center justify-center min-h-[60vh] p-4 text-center space-y-4">
              <div className="bg-yellow-100 p-4 rounded-full"><AlertCircle className="h-12 w-12 text-yellow-600" /></div>
              <h2 className="text-xl font-bold text-foreground">الحساب غير مكتمل</h2>
              <p className="text-muted-foreground max-w-xs">يرجى إكمال بياناتك الشخصية والمركبة لتتمكن من رؤية الطلبات.</p>
              <Button onClick={() => router.push('/carrier/profile')}>إكمال الملف الشخصي</Button>
          </div>
      );
  }

  if (hasActiveTrip && activeTrip) {
      return (
          <div className="container mx-auto p-4 space-y-4 pb-24">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
                  <Navigation className="h-5 w-5 text-blue-600 mt-1 shrink-0" />
                  <div>
                      <h3 className="font-bold text-blue-800">وضع رحلة العودة</h3>
                      <p className="text-sm text-blue-600">
                          بما أنك في رحلة نشطة إلى <strong>{getCityName(activeTrip.destination)}</strong>, 
                          يقوم النظام الآن بالبحث حصراً عن طلبات تعيدك من هناك.
                      </p>
                  </div>
              </div>
              
              {opportunities.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {opportunities.map((trip) => (
                          <RequestCard key={trip.id} tripRequest={trip} onOffer={() => openOfferDialog(trip)} />
                      ))}
                  </div>
              ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                      <Ban className="h-12 w-12 mb-2 opacity-20" />
                      <p>لا توجد طلبات عودة متاحة حالياً من {getCityName(activeTrip.destination)}.</p>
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

  return (
    <div className="container mx-auto p-4 space-y-4 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
                <DollarSign className="h-6 w-6 text-primary" />
                سوق الفرص
            </h1>
            <p className="text-xs text-muted-foreground">
                طلبات الركاب المتاحة ضمن نطاقك ({getCityName(profile.jurisdiction?.origin || '')} - {getCityName(profile.jurisdiction?.destination || '')})
            </p>
        </div>
        {/* --- [SC-143-R] RESTORED REFRESH BUTTON --- */}
        <Button variant="outline" size="sm" onClick={fetchOpportunities} disabled={isFetching}>
            {isFetching ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <RefreshCw className="ml-2 h-4 w-4" />}
            تحديث
        </Button>
      </div>

      {/* List */}
      {isFetching && opportunities.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
        </div>
      ) : opportunities.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {opportunities.map((trip) => (
            <RequestCard key={trip.id} tripRequest={trip} onOffer={() => openOfferDialog(trip)} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center space-y-4 border-2 border-dashed rounded-lg">
          <div className="bg-muted p-4 rounded-full"><DollarSign className="h-8 w-8 text-muted-foreground" /></div>
          <h3 className="text-lg font-semibold">لا توجد فرص متاحة حالياً</h3>
          <p className="text-sm text-muted-foreground max-w-xs">
            سيتم إعلامك فور وصول طلبات جديدة تناسب مسارك وسعة مركبتك.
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
