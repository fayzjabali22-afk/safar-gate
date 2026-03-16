'use client';

import { useParams, useRouter } from 'next/navigation';
import { useDoc, useFirestore, useMemoFirebase, useCollection } from '@/firebase';
import { doc, collection, query, where, limit, updateDoc, serverTimestamp } from 'firebase/firestore';
import { TicketHeader } from '@/components/traveler/ticket-header';
import { HeroTicket } from '@/components/history/hero-ticket';
import { ProxyWaitingState } from '@/components/traveler/proxy-waiting-state';
import { Skeleton } from '@/components/ui/skeleton';
import type { Trip, Booking } from '@/lib/data';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMemo, useEffect } from 'react';

/**
 * @page SmartTicketPage
 * @description THE REINFORCED NEURAL HUB (STERILIZED - V14.0 - SCR-916)
 * [V14.0]: Injected SCR-916: Lazy Fetching & Live Radar Integration.
 * Protocol 88: Resource Protection (Zero-Waste Query).
 */
export default function SmartTicketPage() {
  const params = useParams();
  const tripId = params.id as string;
  const firestore = useFirestore();
  const router = useRouter();
  
  // [SCR-914] Sovereign Pulse Sensor: Renders only once per session
  useEffect(() => {
    if (!firestore || !tripId) return;

    const transmitViewPulse = async () => {
      const storageKey = `safar_ticket_viewed_${tripId}`;
      if (typeof window !== 'undefined' && sessionStorage.getItem(storageKey)) return;

      try {
        const tripRef = doc(firestore, 'trips', tripId);
        await updateDoc(tripRef, { viewedAt: serverTimestamp() });
        sessionStorage.setItem(storageKey, 'true');
      } catch (error) {
        console.warn("[Pulse Sensor] Transmission silenced.");
      }
    };

    transmitViewPulse();
  }, [firestore, tripId]);

  // [PROTOCOL 88]: Sovereign Trip Pulse
  const tripRef = useMemoFirebase(() => {
    if (!firestore || !tripId) return null;
    return doc(firestore, 'trips', tripId);
  }, [firestore, tripId]);

  const { data: trip, isLoading: isTripLoading } = useDoc<Trip>(tripRef);

  // [SCR-916] Protocol 88: Sovereign Lazy Fetching (Zero-Waste Query)
  // Logic: Do NOT query bookings if trip is still awaiting offers.
  const bookingQuery = useMemoFirebase(() => {
    if (!firestore || !tripId) return null;
    if (trip?.status === 'Awaiting-Offers') return null;

    return query(
      collection(firestore, 'bookings'),
      where('tripId', '==', tripId),
      limit(1)
    );
  }, [firestore, tripId, trip?.status]);

  const { data: bookingList, isLoading: isLoadingBooking } = useCollection<Booking>(bookingQuery);
  const booking = useMemo(() => bookingList?.[0] || null, [bookingList]);

  const isLoading = isTripLoading || isLoadingBooking;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center">
        <Skeleton className="h-24 w-full max-w-md sticky top-0" />
        <main className="w-full max-w-md p-4 space-y-6">
          <Skeleton className="h-64 w-full rounded-[2.5rem]" />
        </main>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8 text-center gap-4">
        <div className="bg-destructive/10 p-6 rounded-full">
            <ShieldAlert className="h-16 w-16 text-destructive opacity-40 animate-pulse" />
        </div>
        <h1 className="text-2xl font-black tracking-tighter">عذراً، التذكرة غير متاحة</h1>
        <p className="text-sm text-muted-foreground font-bold">ربما تمَّ إلغاء الرحلة أو أنَّ الرابط غير صالح.</p>
        <Button variant="outline" className="rounded-2xl h-12 px-8 font-black" onClick={() => router.push('/')}>العودة للرئيسية</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center w-full pb-32 overscroll-none" dir="rtl">
      
      <div className="w-full max-w-md mx-auto sticky top-0 z-50">
         <TicketHeader tripId={tripId} carrierId={trip.carrierId} tripStatus={trip.status} />
      </div>

      <main className="flex-1 w-full max-w-md mx-auto p-4">
          <LocalErrorBoundary fallbackTitle="تعثرت البوابة الذكية">
            {booking ? (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    <HeroTicket 
                        trip={trip} 
                        booking={booking} 
                        onRateTrip={() => {}} 
                        onCancelBooking={() => {}} 
                        onMessageCarrier={() => {}} 
                        onMessageGroup={() => {}}
                    />
                    <div className="bg-primary/5 p-4 rounded-3xl border border-primary/10 flex items-center gap-3">
                        <ShieldCheck className="h-5 w-5 text-primary" />
                        <p className="text-[10px] font-bold text-muted-foreground">هذه التذكرة موثقة رقمياً ومحمية بختم سفريات السيادي.</p>
                    </div>
                </div>
            ) : (
                /* [SCR-916]: Live Radar waiting state */
                <ProxyWaitingState trip={trip} />
            )}
          </LocalErrorBoundary>
      </main>

    </div>
  );
}
