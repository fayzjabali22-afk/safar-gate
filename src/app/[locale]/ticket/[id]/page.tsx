
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useDoc, useFirestore, useMemoFirebase, useCollection } from '@/firebase';
import { doc, collection, query, where, limit } from 'firebase/firestore';
import { TicketHeader } from '@/components/traveler/ticket-header';
import { HeroTicket } from '@/components/history/hero-ticket';
import { Skeleton } from '@/components/ui/skeleton';
import type { Trip, Booking } from '@/lib/data';
import { useUserProfile } from '@/hooks/use-user-profile';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { ShieldAlert, Loader2, CheckCircle2, Clock, MapPin, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMemo } from 'react';
import { cn } from '@/lib/utils';

/**
 * @page SmartTicketPage
 * @description THE REINFORCED UNIVERSAL SMART TICKET (STERILIZED - V8.0 - SCR-830)
 * [SCR-830]: Injected Sovereign Progress Tracker for Proxy Bookings.
 * Protocol 13: Anti-CLS and mobile-first touch layout.
 * Protocol 88: Memoized arterial pulses for zero-waste reads.
 */

// [COMPONENT]: Local Progress Pulse (Passive View)
function ProxyProgressTracker({ status }: { status: string }) {
  const steps = [
    { label: 'إنشاء الطلب', active: true, done: true },
    { label: 'موافقة الناقل', active: status === 'Pending-Carrier-Confirmation', done: status !== 'Pending-Carrier-Confirmation' && status !== 'Awaiting-Offers' },
    { label: 'إصدار التذكرة', active: false, done: false }
  ];

  return (
    <div className="w-full py-6 px-4 bg-card border border-primary/10 rounded-[2.5rem] shadow-inner space-y-6">
        <div className="flex justify-between items-center relative">
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-muted -translate-y-1/2 z-0" />
            {steps.map((step, i) => (
                <div key={i} className="relative z-10 flex flex-col items-center gap-2">
                    <div className={cn(
                        "h-8 w-8 rounded-full flex items-center justify-center border-2 transition-all duration-500",
                        step.done ? "bg-primary border-primary text-black" : 
                        step.active ? "bg-background border-primary text-primary animate-pulse" : "bg-muted border-muted text-muted-foreground"
                    )}>
                        {step.done ? <CheckCircle2 className="h-5 w-5" /> : <Clock className="h-4 w-4" />}
                    </div>
                    <span className={cn("text-[9px] font-black uppercase tracking-tighter", step.active || step.done ? "text-primary" : "text-muted-foreground")}>
                        {step.label}
                    </span>
                </div>
            ))}
        </div>
    </div>
  );
}

export default function SmartTicketPage() {
  const params = useParams();
  const tripId = params.id as string;
  const firestore = useFirestore();
  const router = useRouter();
  const { profile } = useUserProfile();
  
  // [PROTOCOL 88]: Sovereign Trip Pulse
  const tripRef = useMemoFirebase(() => {
    if (!firestore || !tripId) return null;
    return doc(firestore, 'trips', tripId);
  }, [firestore, tripId]);

  const { data: trip, isLoading: isTripLoading } = useDoc<Trip>(tripRef);

  // [PROTOCOL 88]: Atomic Booking Linkage (limit 1)
  const bookingQuery = useMemoFirebase(() => {
    if (!firestore || !tripId) return null;
    return query(
      collection(firestore, 'bookings'),
      where('tripId', '==', tripId),
      limit(1)
    );
  }, [firestore, tripId]);

  const { data: bookingList, isLoading: isLoadingBooking } = useCollection<Booking>(bookingQuery);
  const booking = useMemo(() => bookingList?.[0] || null, [bookingList]);

  const isLoading = isTripLoading || isLoadingBooking;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center">
        <Skeleton className="h-16 w-full max-w-md sticky top-0" />
        <main className="w-full max-w-md p-4 space-y-6">
          <Skeleton className="h-64 w-full rounded-[2.5rem]" />
          <Skeleton className="h-32 w-full rounded-[2.5rem]" />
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
        <p className="text-sm text-muted-foreground font-bold">ربما تمَّ إلغاء الرحلة أو أنَّ الرابط غير صالح في سجلات القلعة.</p>
        <Button variant="outline" className="rounded-2xl h-12 px-8 font-black" onClick={() => router.push('/')}>العودة للرئيسية</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center w-full pb-32 overscroll-none" dir="rtl">
      
      {/* [SCR-703] THE INJECTED SOVEREIGN HEADER */}
      <div className="w-full max-w-md mx-auto sticky top-0 z-50">
         <TicketHeader tripId={tripId} carrierId={trip.carrierId} />
      </div>

      <main className="flex-1 w-full max-w-md mx-auto p-4 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-1000">
          <LocalErrorBoundary fallbackTitle="تعثرت التذكرة الذكية">
            {booking ? (
                <div className="space-y-6">
                    <HeroTicket 
                        trip={trip} 
                        booking={booking} 
                        onRateTrip={() => {}} 
                        onCancelBooking={() => {}} 
                        onMessageCarrier={() => {}} 
                    />
                    <div className="bg-primary/5 p-4 rounded-3xl border border-primary/10 flex items-center gap-3">
                        <ShieldCheck className="h-5 w-5 text-primary" />
                        <p className="text-[10px] font-bold text-muted-foreground">هذه التذكرة موثقة رقمياً ومحمية بختم سفريات السيادي.</p>
                    </div>
                </div>
            ) : (
                <div className="space-y-6">
                    <ProxyProgressTracker status={trip.status} />
                    
                    <div className="bg-card border-2 border-dashed border-primary/20 p-8 rounded-[3rem] text-center space-y-6 shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                            <MapPin className="h-32 w-32" />
                        </div>
                        
                        <div className="bg-primary/10 p-4 rounded-full w-fit mx-auto border border-primary/20">
                            <Loader2 className="h-12 w-12 text-primary animate-spin" />
                        </div>
                        
                        <div className="space-y-2">
                            <h2 className="text-2xl font-black tracking-tight text-foreground">بانتظار تأكيد الكابتن</h2>
                            <p className="text-sm text-muted-foreground font-bold leading-relaxed px-4">
                                أيها المسافر، تمَّ استلام طلبك بنجاح عبر الوكيل السيادي. نحن الآن بانتظار موافقة الناقل النهائية لإصدار تذكرتك.
                            </p>
                        </div>

                        <div className="bg-muted/30 p-4 rounded-2xl text-right space-y-2">
                            <p className="text-[10px] font-black uppercase text-primary tracking-widest">تفاصيل الرحلة المحجوزة:</p>
                            <div className="flex justify-between items-center text-xs font-bold">
                                <span className="text-muted-foreground">المسار:</span>
                                <span>{trip.origin} ⬅ {trip.destination}</span>
                            </div>
                            <div className="flex justify-between items-center text-xs font-bold">
                                <span className="text-muted-foreground">التاريخ:</span>
                                <span>{new Date(trip.departureDate).toLocaleDateString('ar-SA')}</span>
                            </div>
                        </div>

                        <p className="text-[10px] text-muted-foreground italic font-medium">
                            * سيتم تحديث هذه الشاشة آلياً فور صدور التذكرة. يرجى الاحتفاظ بالرابط.
                        </p>
                    </div>
                </div>
            )}
          </LocalErrorBoundary>
      </main>

    </div>
  );
}
