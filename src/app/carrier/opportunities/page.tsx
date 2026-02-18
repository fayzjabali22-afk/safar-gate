
'use client';

import { useMemo, useState, useCallback, useEffect } from 'react';
import { useUser, useFirestore, useDoc } from '@/firebase';
import { collection, query, where, orderBy, limit, doc, getDocs } from 'firebase/firestore'; 
import type { Trip } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  DollarSign, 
  AlertCircle,
  Navigation,
  Ban,
  RefreshCw,
  Loader2
} from 'lucide-react';
import { OfferDialog } from '@/components/carrier/offer-dialog';
import { useUserProfile } from '@/hooks/use-user-profile';
import { useOfferDialog } from '@/hooks/use-offer-dialog';
import { getCityName } from '@/lib/constants';
import { RequestCard } from '@/components/carrier/request-card';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';

/**
 * @file src/app/carrier/opportunities/page.tsx
 * @description OPPORTUNITIES RADAR [STERILIZED CMD-327]
 * Enforces standardized city keys for "Return Trip" and "Jurisdiction" matching.
 * Prevents "Semantic Noise" by using atomic keys from constants.ts.
 */

export default function OpportunitiesPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const router = useRouter(); 
  const { profile, loading: loadingProfile } = useUserProfile();
  const { toast } = useToast();
  
  const activeTripRef = useMemo(() => {
      if (!firestore || !profile?.currentActiveTripId) return null;
      return doc(firestore, 'trips', profile.currentActiveTripId);
  }, [firestore, profile?.currentActiveTripId]);

  const { data: activeTrip } = useDoc<Trip>(activeTripRef);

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

  // [CMD-327] ATOMIC KEY MATCHING ENGINE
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

    // Priority 1: Return Trip Radar (Uses destination atomic key)
    if (profile.currentActiveTripId && activeTrip) {
       constraints.push(where('origin', '==', activeTrip.destination.toLowerCase().trim()));
    } 
    // Priority 2: Jurisdiction Radar (Uses origin/destination keys)
    else if (profile.jurisdiction?.origin) {
       const keys = [
           profile.jurisdiction.origin.toLowerCase().trim(), 
           profile.jurisdiction.destination.toLowerCase().trim()
       ];
       constraints.push(where('origin', 'in', keys));
    } 
    // Fallback: General Market
    else {
       constraints.push(where('requestType', '==', 'General'));
    }
    
    return query(collection(firestore, 'trips'), ...constraints);
  }, [firestore, user, profile, activeTrip]);

  const [opportunities, setOpportunities] = useState<Trip[]>([]);
  const [isFetching, setIsFetching] = useState(true);

  const fetchOpportunities = useCallback(async () => {
      if (!opportunitiesQuery || !user) return;
      setIsFetching(true);
      try {
          const querySnapshot = await getDocs(opportunitiesQuery);
          const fetchedTrips = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Trip));
          // Client-side cleanup of own requests
          setOpportunities(fetchedTrips.filter(trip => trip.userId !== user.uid));
      } catch (error) {
          console.error("Market Radar Error:", error);
          toast({ variant: "destructive", title: "فشل تحديث الرادار" });
      } finally {
          setIsFetching(false);
      }
  }, [opportunitiesQuery, user, toast]);

  useEffect(() => {
      if(opportunitiesQuery) fetchOpportunities();
  }, [opportunitiesQuery, fetchOpportunities]); 

  const hasActiveTrip = !!profile?.currentActiveTripId;
  const loading = loadingProfile || isFetching;

  if (loading && opportunities.length === 0) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (!profile) return null;

  if (profile.isPartial || !profile.jurisdiction?.origin) {
      return (
          <div className="flex flex-col items-center justify-center min-h-[60vh] p-4 text-center space-y-4">
              <div className="bg-yellow-100 p-4 rounded-full"><AlertCircle className="h-12 w-12 text-yellow-600" /></div>
              <h2 className="text-xl font-bold">رادار الاختصاص معطل</h2>
              <p className="text-muted-foreground max-w-xs">يرجى تحديد "النطاق الدولي" في الشروط الدائمة لتفعيل البحث الذكي.</p>
              <Button onClick={() => router.push('/carrier/conditions')}>تحديد الاختصاص المهني</Button>
          </div>
      );
  }

  return (
    <div className="container mx-auto p-4 space-y-4 pb-24 animate-in fade-in">
      <div className="flex items-center justify-between">
        <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
                <DollarSign className="h-6 w-6 text-primary" />
                سوق الفرص الذكي
            </h1>
            <p className="text-xs text-muted-foreground">
                {hasActiveTrip ? `رادار العودة من: ${getCityName(activeTrip?.destination || '')}` : `مطابقة الاختصاص: ${getCityName(profile.jurisdiction.origin)} - ${getCityName(profile.jurisdiction.destination)}`}
            </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchOpportunities} disabled={isFetching} className="rounded-full h-10 px-4">
            {isFetching ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <RefreshCw className="ml-2 h-4 w-4" />}
            تحديث الرادار
        </Button>
      </div>

      {hasActiveTrip && activeTrip && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3 shadow-sm">
              <Navigation className="h-5 w-5 text-blue-600 mt-1 shrink-0" />
              <div>
                  <h3 className="font-bold text-blue-800 text-sm">وضع رحلة العودة (Return Logic)</h3>
                  <p className="text-xs text-blue-600 opacity-80">
                      أنت الآن في رحلة نشطة إلى <strong>{getCityName(activeTrip.destination)}</strong>. يعرض الرادار فقط الطلبات التي تعيدك لموطن انطلاقك.
                  </p>
              </div>
          </div>
      )}

      {opportunities.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {opportunities.map((trip) => (
            <RequestCard key={trip.id} tripRequest={trip} onOffer={() => openOfferDialog(trip)} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center space-y-4 border-2 border-dashed rounded-3xl bg-muted/10">
          <div className="bg-background p-4 rounded-full shadow-sm"><DollarSign className="h-8 w-8 text-muted-foreground opacity-20" /></div>
          <h3 className="text-lg font-semibold opacity-50">لا توجد فرص مطابقة حالياً</h3>
          <p className="text-xs text-muted-foreground max-w-xs">سيتم إعلامك فور ظهور ركاب ضمن اختصاصك المهني.</p>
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
