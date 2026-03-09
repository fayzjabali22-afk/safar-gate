'use client';

import { useParams, useRouter } from 'next/navigation';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc, collection, query, where, getDocs, limit } from 'firebase/firestore';
import { TicketHeader } from '@/components/traveler/ticket-header';
import { HeroTicket } from '@/components/history/hero-ticket';
import { Skeleton } from '@/components/ui/skeleton';
import type { Trip, Booking } from '@/lib/data';
import { useEffect, useState } from 'react';
import { useUserProfile } from '@/hooks/use-user-profile';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { ShieldAlert, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * @page SmartTicketPage
 * @description THE UNIVERSAL SMART TICKET (SC-703 V1.0)
 * Handles both direct and proxy-booked trips via unified SSOT logic.
 * Protocol 16: Sterilized. Protocol 88: Zero Redundant Reads.
 */
export default function SmartTicketPage() {
  const params = useParams();
  const tripId = params.id as string;
  const firestore = useFirestore();
  const router = useRouter();
  const { profile } = useUserProfile();
  
  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoadingBooking, setIsLoadingBooking] = useState(true);

  // [PROTOCOL 88]: Sovereign Trip Pulse
  const tripRef = useMemoFirebase(() => {
    if (!firestore || !tripId) return null;
    return doc(firestore, 'trips', tripId);
  }, [firestore, tripId]);

  const { data: trip, isLoading: isTripLoading } = useDoc<Trip>(tripRef);

  // [SSOT]: Fetch Associated Booking
  useEffect(() => {
    const fetchBooking = async () => {
      if (!firestore || !tripId) return;
      try {
        const bookingsQ = query(
          collection(firestore, 'bookings'),
          where('tripId', '==', tripId),
          limit(1)
        );
        const snap = await getDocs(bookingsQ);
        if (!snap.empty) {
          setBooking({ id: snap.docs[0].id, ...snap.docs[0].data() } as Booking);
        }
      } catch (e) {
        console.warn("[Ticket Artery] Booking fetch rupture:", e);
      } finally {
        setIsLoadingBooking(false);
      }
    };
    fetchBooking();
  }, [firestore, tripId]);

  const isLoading = isTripLoading || isLoadingBooking;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center">
        <Skeleton className="h-16 w-full max-w-md sticky top-0" />
        <main className="w-full max-w-md p-4 space-y-6">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </main>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8 text-center gap-4">
        <ShieldAlert className="h-16 w-16 text-destructive opacity-20" />
        <h1 className="text-xl font-black">عذراً، التذكرة غير متاحة</h1>
        <p className="text-sm text-muted-foreground">ربما تمَّ إلغاء الرحلة أو أنَّ الرابط غير صالح.</p>
        <Button variant="outline" onClick={() => router.push('/')}>العودة للرئيسية</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center w-full pb-20 overscroll-none" dir="rtl">
      
      {/* [SCR-703] THE INJECTED SOVEREIGN HEADER */}
      <div className="w-full max-w-md mx-auto sticky top-0 z-50">
         <TicketHeader tripId={tripId} carrierId={trip.carrierId} />
      </div>

      <main className="flex-1 w-full max-w-md mx-auto p-4 space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <LocalErrorBoundary fallbackTitle="تعثرت التذكرة الذكية">
            {booking ? (
                <HeroTicket 
                    trip={trip} 
                    booking={booking} 
                    onRateTrip={() => {}} 
                    onCancelBooking={() => {}} 
                    onMessageCarrier={() => {}} 
                />
            ) : (
                <div className="bg-primary/5 border-2 border-dashed border-primary/20 p-8 rounded-[2.5rem] text-center space-y-4 shadow-inner">
                    <Loader2 className="h-12 w-12 text-primary mx-auto animate-spin opacity-40" />
                    <h2 className="text-xl font-black tracking-tight">بانتظار تأكيد الحجز</h2>
                    <p className="text-xs text-muted-foreground font-bold leading-relaxed">
                        أيها المسافر، تمَّ استلام طلبك عبر الوكيل. التذكرة ستظهر هنا فور قبول الناقل للطلب. يرجى إبقاء هذه الصفحة مفتوحة.
                    </p>
                </div>
            )}
          </LocalErrorBoundary>
      </main>

    </div>
  );
}
