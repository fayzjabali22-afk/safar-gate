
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
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMemo, useEffect } from 'react';
import { FloatingChatBubble } from '@/components/traveler/floating-chat-bubble';

/**
 * @page SmartTicketPage
 * @description THE REINFORCED NEURAL HUB (STERILIZED - V17.0 - GRAND PURGE)
 * [SCR-921]: Eradicated Double Echo & Ghost Twinning. 
 * [TIME NUCLEUS]: Fixed UTC Sync for all snapshots.
 * Protocol 16: Sterilized. Protocol 88: Zero Network Chatter.
 */
export default function SmartTicketPage() {
  const params = useParams();
  const tripId = params.id as string;
  const firestore = useFirestore();
  const router = useRouter();
  
  // [SCR-914] Pulse Sensor: Track ticket views once per session
  useEffect(() => {
    if (!firestore || !tripId) return;

    const transmitViewPulse = async () => {
      const storageKey = `safar_ticket_viewed_${tripId}`;
      if (typeof window !== 'undefined' && sessionStorage.getItem(storageKey)) return;

      try {
        const tripRef = doc(firestore, 'trips', tripId);
        // [SCR-921] Atomic Stamp: Using serverTimestamp for the Time Nucleus
        await updateDoc(tripRef, { viewedAt: serverTimestamp() });
        sessionStorage.setItem(storageKey, 'true');
      } catch (error) {
        console.warn("[Pulse Sensor] Transmission silenced.");
      }
    };

    transmitViewPulse();
  }, [firestore, tripId]);

  // [SSOT]: Single Reference Pulse
  const tripRef = useMemoFirebase(() => {
    if (!firestore || !tripId) return null;
    return doc(firestore, 'trips', tripId);
  }, [firestore, tripId]);

  const { data: trip, isLoading: isTripLoading } = useDoc<Trip>(tripRef);

  // [SCR-916] Lazy Fetching: Artery opens only if status demands it
  const bookingQuery = useMemoFirebase(() => {
    const status = trip?.status;
    if (!firestore || !tripId || status === 'Awaiting-Offers' || status === 'Pending-Carrier-Confirmation') return null;

    return query(
      collection(firestore, 'bookings'),
      where('tripId', '==', tripId),
      limit(1)
    );
  }, [firestore, tripId, trip?.status]);

  const { data: bookingList, isLoading: isLoadingBooking } = useCollection<Booking>(bookingQuery);
  
  const booking = useMemo(() => bookingList?.[0] || null, [bookingList]);

  // [SCR-921] Time Nucleus Sync: Stabilize server time for child components
  const serverTime = useMemo(() => {
    if (!trip?.createdAt) return new Date();
    return typeof trip.createdAt.toDate === 'function' ? trip.createdAt.toDate() : new Date(trip.createdAt);
  }, [trip?.createdAt]);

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
        <h1 className="text-2xl font-black tracking-tighter text-white">عذراً، التذكرة غير متاحة</h1>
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
                </div>
            ) : (
                <ProxyWaitingState trip={trip} serverTime={serverTime} />
            )}
          </LocalErrorBoundary>
      </main>

      {/* [SCR-917] Hybrid Sovereign Chat */}
      <FloatingChatBubble tripId={tripId} />
    </div>
  );
}
