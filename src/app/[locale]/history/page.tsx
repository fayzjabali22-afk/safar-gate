
'use client';

import { useMemo, useState } from 'react';
import { useRouter, usePathname } from '@/i18n/routing';
import { useSearchParams } from 'next/navigation';
import { AppLayout } from '@/components/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useUser, useFirestore, useCollection, useFunctions, useDoc, useMemoFirebase } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import type { Trip, Offer, Booking, UserProfile } from '@/lib/data';
import { PackageOpen, LayoutGrid, ArrowRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { doc, serverTimestamp, collection, query, where, runTransaction, increment, limit } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { OfferDecisionRoom } from '@/components/offer-decision-room';
import { RateTripDialog } from '@/components/trip-closure/rate-trip-dialog';
import { CancellationDialog } from '@/components/booking/cancellation-dialog';
import { ChatDialog } from '@/components/chat/chat-dialog';
import { BookingPaymentDialog } from '@/components/booking/booking-payment-dialog';
import { PendingPaymentCard, PendingConfirmationCard, AwaitingOffersCard } from '@/components/history/status-cards';
import { HeroTicket } from '@/components/history/hero-ticket';
import { useUserProfile } from '@/hooks/use-user-profile';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { useTripActions } from '@/hooks/use-trip-actions';

/**
 * @component AwaitingOffersWrapper
 * @description THE ARTERIAL MATCHER [SC-806 V2.6]
 */
function AwaitingOffersWrapper({ 
    trip, 
    onClick, 
    onWithdraw 
}: { 
    trip: Trip, 
    onClick: () => void, 
    onWithdraw: () => void 
}) {
    const firestore = useFirestore();
    
    const offersQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'trips', trip.id, 'offers'));
    }, [firestore, trip.id]);
    const { data: offers } = useCollection(offersQuery);

    const radarQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        const tripDateDay = trip.departureDate.split('T')[0];
        const nextDay = new Date(new Date(tripDateDay).getTime() + 86400000).toISOString().split('T')[0];

        return query(
            collection(firestore, 'trips'),
            where('status', '==', 'Planned'),
            where('origin', '==', trip.origin),
            where('destination', '==', trip.destination),
            where('departureDate', '>=', tripDateDay),
            where('departureDate', '<', nextDay),
            where('availableSeats', '>=', trip.passengers || 1),
            limit(10)
        );
    }, [firestore, trip.origin, trip.destination, trip.departureDate, trip.passengers]);
    
    const { data: matches } = useCollection(radarQuery);

    return (
        <AwaitingOffersCard 
            trip={trip} 
            offerCount={offers?.length || 0}
            matchingTripCount={matches?.length || 0}
            onClick={onClick} 
            onWithdraw={onWithdraw} 
        />
    );
}

/**
 * @component ConfirmedTripWrapper
 * @description THE ARTERIAL IDENTITY DISPATCHER [SC-806 V2.6]
 */
const ConfirmedTripWrapper = ({ booking, onRate, onCancel, onChat }: any) => {
    const firestore = useFirestore();
    const tripRef = useMemoFirebase(() => firestore ? doc(firestore, 'trips', booking.tripId) : null, [firestore, booking.tripId]);
    const { data: trip } = useDoc<Trip>(tripRef);
    
    const carrierRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', booking.carrierId) : null, [firestore, booking.carrierId]);
    const { data: carrierProfile } = useDoc<UserProfile>(carrierRef);

    if (!trip) return <Skeleton className="h-48 w-full rounded-lg mb-4" />;
    
    return (
        <HeroTicket 
            trip={trip} 
            booking={booking} 
            carrierProfile={carrierProfile}
            onRateTrip={onRate} 
            onCancelBooking={onCancel} 
            onMessageCarrier={onChat} 
        />
    );
};

/**
 * @page HistoryPage
 * @description THE REINFORCED OPS ROOM (SC-806 V2.6)
 * [SC-888/889]: Eradicated deleteDoc in favor of Atomic Cancellation Reactor (Soft Delete).
 */
export default function HistoryPage() {
  const { toast } = useToast();
  const { user, isUserLoading } = useUser();
  const { profile, isEngaged, engagementType, activeEngagement, isLoading: isProfileLoading } = useUserProfile();
  const firestore = useFirestore();
  const functions = useFunctions();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { cancelTrip } = useTripActions();

  const showDecisionRoom = searchParams.get('view') === 'decision';

  const setView = (view: 'list' | 'decision') => {
    const params = new URLSearchParams(searchParams.toString());
    if (view === 'decision') params.set('view', 'decision');
    else params.delete('view');
    router.replace(`${pathname}?${params.toString()}`);
  };

  const [isProcessing, setIsProcessing] = useState(false);
  const [isRatingDialogOpen, setIsRatingDialogOpen] = useState(false);
  const [selectedTripForClosure, setSelectedTripForClosure] = useState<Trip | null>(null);
  const [isCancellationDialogOpen, setIsCancellationDialogOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [itemToCancel, setItemToCancel] = useState<{ trip: Trip, booking: Booking } | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [selectedChatInfo, setSelectedChatInfo] = useState<{ id: string; title: string; otherPartyId?: string } | null>(null);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
  const [selectedBookingForPayment, setSelectedBookingForPayment] = useState<Booking | null>(null);

  const activeBooking = engagementType === 'BOOKING' ? activeEngagement?.data as Booking : null;
  const activeIntent = engagementType === 'INTENT' ? activeEngagement?.data as Trip : null;

  const offersQuery = useMemoFirebase(() => {
    if (!firestore || !activeIntent) return null;
    return query(collection(firestore, 'trips', activeIntent.id, 'offers'));
  }, [firestore, activeIntent?.id]);
  const { data: offers } = useCollection<Offer>(offersQuery);

  const handleAcceptOffer = async (trip: Trip, offer: Offer) => {
    if (!firestore || !user) return;
    setIsProcessing(true);
    try {
      await runTransaction(firestore, async (transaction) => {
        const tripRef = doc(firestore, 'trips', trip.id);
        const offerRef = doc(firestore, 'trips', trip.id, 'offers', offer.id);
        const bookingRef = doc(collection(firestore, 'bookings'));
        transaction.update(tripRef, { status: 'Pending-Carrier-Confirmation', carrierId: offer.carrierId, price: offer.price, currency: offer.currency, acceptedOfferId: offer.id, updatedAt: serverTimestamp() });
        transaction.update(offerRef, { status: 'Accepted' });
        transaction.set(bookingRef, { id: bookingRef.id, tripId: trip.id, userId: user.uid, carrierId: offer.carrierId, seats: trip.passengers || 1, status: 'Pending-Carrier-Confirmation', totalPrice: offer.price, currency: offer.currency, passengersDetails: trip.passengersDetails || [], createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      });
      toast({ title: "تم قبول العرض بنجاح! 🎉" });
      setView('list');
    } catch (e: any) {
      toast({ variant: "destructive", title: "فشل قبول العرض" });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!firestore || !selectedBookingForPayment) return;
    setIsConfirmingPayment(true);
    await runTransaction(firestore, async (transaction) => {
        const tripRef = doc(firestore, 'trips', selectedBookingForPayment.tripId);
        const bookingRef = doc(firestore, 'bookings', selectedBookingForPayment.id);
        const tripSnap = await transaction.get(tripRef);
        if (!tripSnap.exists()) throw new Error("الرحلة غير موجودة.");
        transaction.update(tripRef, { availableSeats: increment(-selectedBookingForPayment.seats), updatedAt: serverTimestamp() });
        transaction.update(bookingRef, { status: 'Confirmed', updatedAt: serverTimestamp(), consentTimestamp: serverTimestamp() });
    }).then(() => {
        toast({ title: "تم تأكيد الحجز!" });
        setIsPaymentDialogOpen(false);
        setIsConfirmingPayment(false);
    }).catch((e) => {
        toast({ variant: "destructive", title: "فشل الدفع" });
        setIsConfirmingPayment(false);
    });
  };

  const handleConfirmCancellation = async () => {
    if (!itemToCancel) return;
    setIsCancelling(true);
    const res = await cancelTrip(itemToCancel.trip, itemToCancel.booking);
    if (res === 'cancelled') {
        setIsCancellationDialogOpen(false);
        setItemToCancel(null);
    }
    setIsCancelling(false);
  };

  /**
   * [SC-888/889] SOFT PURGE ENFORCEMENT
   * No longer uses deleteDoc. Calls the Atomic Reactor to archive the request properly.
   * This ensures the record is kept in 'Cancelled' status for audit and history.
   */
  const handleWithdrawRequest = async (tripId: string) => {
    if (!confirm('هل أنت متأكد من رغبتك في سحب هذا الطلب من السوق؟')) return;
    setIsProcessing(true);
    const res = await cancelTrip({ id: tripId } as Trip);
    if (res === 'cancelled') {
        toast({ title: "تم سحب الطلب وتوثيقه بنجاح ✅" });
    }
    setIsProcessing(false);
  };

  const isLoading = isUserLoading || isProfileLoading;
  if (isLoading) return <div className="flex h-screen items-center justify-center">جاري معايرة النبض...</div>;

  return (
    <AppLayout profile={profile} user={user} isEngaged={isEngaged} engagementType={engagementType}>
      <div className="w-full p-4 space-y-6 pb-24">
        
        <Card className="bg-card border-primary/50">
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle>{showDecisionRoom ? 'غرفة اتخاذ القرار' : 'غرفة عمليات الحجز'}</CardTitle>
                        <CardDescription>{showDecisionRoom ? 'قارن بين العروض واختر الأنسب لك.' : 'تابع كل طلباتك وحجوزاتك النشطة.'}</CardDescription>
                    </div>
                    {!isEngaged && !showDecisionRoom && (
                        <Button variant="outline" size="sm" onClick={() => router.push('/dashboard')}>
                            <LayoutGrid className="ml-2 h-4 w-4" /> العودة للساحة
                        </Button>
                    )}
                    {showDecisionRoom && (
                        <Button variant="ghost" size="sm" onClick={() => setView('list')} className="gap-1">
                            <ArrowRight className="h-4 w-4" /> رجوع للموجز
                        </Button>
                    )}
                </div>
            </CardHeader>
        </Card>

        <LocalErrorBoundary fallbackTitle="تعثرت وحدة العمليات">
            {engagementType === 'INTENT' && activeIntent && (
                <>
                    {showDecisionRoom ? (
                        <OfferDecisionRoom 
                            trip={activeIntent}
                            offers={offers || []}
                            onAcceptOffer={handleAcceptOffer}
                            isProcessing={isProcessing}
                            onBack={() => setView('list')}
                        />
                    ) : (
                        <AwaitingOffersWrapper 
                            trip={activeIntent} 
                            onClick={() => setView('decision')} 
                            onWithdraw={() => handleWithdrawRequest(activeIntent.id)} 
                        />
                    )}
                </>
            )}

            {engagementType === 'BOOKING' && activeBooking && (
                <>
                    {activeBooking.status === 'Pending-Payment' && (
                        <PendingPaymentCard 
                            booking={activeBooking} 
                            onClick={() => { setSelectedBookingForPayment(activeBooking); setIsPaymentDialogOpen(true); }} 
                        />
                    )}
                    {activeBooking.status === 'Pending-Carrier-Confirmation' && (
                        <PendingConfirmationCard booking={activeBooking} />
                    )}
                    {(activeBooking.status === 'Confirmed' || activeBooking.status === 'Rated' || activeBooking.status === 'Completed') && (
                        <ConfirmedTripWrapper 
                            booking={activeBooking} 
                            onRate={(t: any) => { setSelectedTripForClosure(t); setIsRatingDialogOpen(true); }}
                            onCancel={(t: any, b: any) => { setItemToCancel({trip: t, booking: b}); setIsCancellationDialogOpen(true); }}
                            onChat={() => {
                                setSelectedChatInfo({ id: activeBooking.id, title: `دردشة الرحلة`, otherPartyId: activeBooking.carrierId });
                                setIsChatOpen(true);
                            }}
                        />
                    )}
                </>
            )}

            {!isEngaged && (
                <div className="text-center py-16 text-muted-foreground border-2 border-dashed border-primary/50 rounded-lg">
                    <PackageOpen className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4"/>
                    <p className="font-bold">لا توجد حجوزات نشطة حالياً.</p>
                    <Button onClick={() => router.push('/dashboard')} className="mt-4">اذهب للوحة التحكم</Button>
                </div>
            )}
        </LocalErrorBoundary>
      </div>

      <RateTripDialog isOpen={isRatingDialogOpen} onOpenChange={setIsRatingDialogOpen} trip={selectedTripForClosure} onConfirm={() => {}} />
      <CancellationDialog 
        isOpen={isCancellationDialogOpen} 
        onOpenChange={setIsCancellationDialogOpen} 
        isCancelling={isCancelling} 
        onConfirm={handleConfirmCancellation}
        trip={itemToCancel?.trip}
      />
      {selectedChatInfo && (
        <ChatDialog 
            isOpen={isChatOpen} 
            onOpenChange={setIsChatOpen} 
            bookingId={selectedChatInfo.id} 
            otherPartyName={selectedChatInfo.title} 
            otherPartyId={selectedChatInfo.otherPartyId} 
        />
      )}
      {selectedBookingForPayment && (
        <BookingPaymentDialog 
            isOpen={isPaymentDialogOpen} 
            onOpenChange={setIsPaymentDialogOpen} 
            trip={{} as Trip} 
            booking={selectedBookingForPayment} 
            onConfirm={handleConfirmPayment} 
            isProcessing={isConfirmingPayment} 
        />
      )}
    </AppLayout>
  );
}
