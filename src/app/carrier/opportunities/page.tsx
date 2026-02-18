'use client';

import { useMemo, useState, useCallback, useEffect } from 'react';
import { useUser, useFirestore, useDoc } from '@/firebase';
import { collection, query, where, orderBy, limit, doc, getDocs } from 'firebase/firestore'; 
import type { Trip } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { DollarSign, AlertCircle, Navigation, RefreshCw, Loader2, Target } from 'lucide-react';
import { OfferDialog } from '@/components/carrier/offer-dialog';
import { useUserProfile } from '@/hooks/use-user-profile';
import { useOfferDialog } from '@/hooks/use-offer-dialog';
import { getCityName } from '@/lib/constants';
import { RequestCard } from '@/components/carrier/request-card';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';

/**
 * @file src/app/carrier/opportunities/page.tsx
 * @description OPPORTUNITIES RADAR [STERILIZED CMD-328]
 * Final Sterilization: Atomic key matching for origin-based market sovereignty.
 */
export default function OpportunitiesPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const router = useRouter(); 
  const { profile, loading: loadingProfile } = useUserProfile();
  const { toast } = useToast();
  
  const activeTripRef = useMemo(() => (!firestore || !profile?.currentActiveTripId) ? null : doc(firestore, 'trips', profile.currentActiveTripId), [firestore, profile]);
  const { data: activeTrip } = useDoc<Trip>(activeTripRef);

  const { selectedTrip, isDialogOpen, priceSuggestion, isSuggestingPrice, openOfferDialog, setIsDialogOpen, handleSuggestPrice, handleSendOffer } = useOfferDialog();

  const opportunitiesQuery = useMemo(() => {
    if (!firestore || !user || !profile || !profile.vehicleCapacity) return null;
    
    const myCategory = (profile as any).vehicleCategory || 'small';
    const baseConstraints = [
      where('status', '==', 'Awaiting-Offers'),
      where('departureDate', '>=', new Date().toISOString()),
      where('passengers', '<=', profile.vehicleCapacity),
      where('preferredVehicle', 'in', ['any', myCategory]),
      orderBy('departureDate', 'asc'),
      limit(50)
    ];

    // Priority 1: Return Trip Radar (If Active Trip Exists)
    // If the carrier is in transit to 'Damascus', they want trips FROM 'Damascus'
    if (profile.currentActiveTripId && activeTrip) {
       const returnOrigin = activeTrip.destination.toLowerCase().trim();
       return query(collection(firestore, 'trips'), where('origin', '==', returnOrigin), ...baseConstraints);
    } 
    
    // Priority 2: Origin Sovereignty (If Idle)
    // If idle, the carrier wants trips FROM their documented origin jurisdiction
    if (profile.jurisdiction?.origin) {
       const primaryOrigin = profile.jurisdiction.origin.toLowerCase().trim();
       return query(collection(firestore, 'trips'), where('origin', '==', primaryOrigin), ...baseConstraints);
    } 
    
    // Fallback: General Market (Global)
    return query(collection(firestore, 'trips'), where('requestType', '==', 'General'), ...baseConstraints);
  }, [firestore, user, profile, activeTrip]);

  const [opportunities, setOpportunities] = useState<Trip[]>([]);
  const [isFetching, setIsFetching] = useState(true);

  const fetchOpportunities = useCallback(async () => {
      if (!opportunitiesQuery || !user) return;
      setIsFetching(true);
      try {
          const snap = await getDocs(opportunitiesQuery);
          // SSOT Filtering: Always exclude own requests
          setOpportunities(snap.docs.map(d => ({ id: d.id, ...d.data() } as Trip)).filter(t => t.userId !== user.uid));
      } catch (err) { 
          console.error("Radar Failure:", err);
          toast({ variant: "destructive", title: "فشل رادار الفرص" }); 
      } finally { setIsFetching(false); }
  }, [opportunitiesQuery, user, toast]);

  useEffect(() => { if(opportunitiesQuery) fetchOpportunities(); }, [opportunitiesQuery, fetchOpportunities]); 

  if (loadingProfile || (isFetching && opportunities.length === 0)) return <div className="p-4 space-y-4"><Skeleton className="h-24 w-full" /><Skeleton className="h-48 w-full" /></div>;
  
  if (!profile || profile.isPartial || !profile.jurisdiction?.origin) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4 px-6">
            <AlertCircle className="h-12 w-12 text-yellow-600" />
            <h2 className="text-xl font-bold">رادار الاختصاص معطل</h2>
            <p className="text-sm text-muted-foreground max-w-xs">يرجى تحديد اختصاصك المهني (بلد الانطلاق والوصول) لتفعيل رادار الفرص الذكي.</p>
            <Button onClick={() => router.push('/carrier/conditions')}>تحديد الاختصاص المهني</Button>
        </div>
      );
  }

  return (
    <div className="container mx-auto p-4 space-y-4 pb-24 animate-in fade-in">
      <div className="flex items-center justify-between">
        <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Target className="h-6 w-6 text-primary" />
              سوق الفرص الذكي
            </h1>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">
              {profile.currentActiveTripId ? 'وضع رحلة العودة نشط' : 'وضع سيادة المنشأ نشط'}
            </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchOpportunities} disabled={isFetching} className="rounded-full h-10 px-4">
          {isFetching ? <Loader2 className="animate-spin h-4 w-4" /> : <RefreshCw className="h-4 w-4" />} 
          تحديث الرادار
        </Button>
      </div>

      {profile.currentActiveTripId && activeTrip ? (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
            <Navigation className="h-5 w-5 text-blue-600 shrink-0" />
            <div>
              <h3 className="font-bold text-blue-800 text-sm">رادار العودة (Return Radar)</h3>
              <p className="text-xs text-blue-600">أنت في الطريق إلى <strong>{getCityName(activeTrip.destination)}</strong>. نبحث لك الآن عن ركاب للعودة من هناك حصراً لضمان ربحية المسار.</p>
            </div>
          </div>
      ) : (
          <div className="bg-muted/30 border border-border rounded-2xl p-4 flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-primary shrink-0" />
            <div>
              <h3 className="font-bold text-foreground text-sm">سيادة المنشأ (Origin Lock)</h3>
              <p className="text-xs text-muted-foreground">يتم عرض الطلبات التي تنطلق من <strong>{getCityName(profile.jurisdiction.origin)}</strong> بناءً على اختصاصك الموثق.</p>
            </div>
          </div>
      )}

      {opportunities.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {opportunities.map(trip => <RequestCard key={trip.id} tripRequest={trip} onOffer={() => openOfferDialog(trip)} />)}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center border-2 border-dashed rounded-3xl bg-muted/10 opacity-50">
          <DollarSign className="h-8 w-8 mb-2" />
          <p className="text-xs font-bold">الرادار نظيف حالياً. لا توجد فرص مطابقة لاختصاصك.</p>
        </div>
      )}

      {selectedTrip && <OfferDialog isOpen={isDialogOpen} onOpenChange={setIsDialogOpen} trip={selectedTrip} suggestion={priceSuggestion} isSuggestingPrice={isSuggestingPrice} onSuggestPrice={handleSuggestPrice} onSendOffer={handleSendOffer} />}
    </div>
  );
}
