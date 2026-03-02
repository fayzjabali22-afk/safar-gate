
'use client';

import { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useUser, useFirestore, useCollection, useDoc, useFunctions } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import type { Trip, Offer, Booking } from '@/lib/data';
import { PackageOpen, MessageSquare, LayoutGrid, ArrowRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { doc, serverTimestamp, collection, query, where, runTransaction, increment, orderBy, deleteDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { OfferDecisionRoom } from '@/components/offer-decision-room';
import { RateTripDialog } from '@/components/trip-closure/rate-trip-dialog';
import { CancellationDialog } from '@/components/booking/cancellation-dialog';
import { ChatDialog } from '@/components/chat/chat-dialog';
import { BookingPaymentDialog } from '@/components/booking/booking-payment-dialog';
import { PendingPaymentCard, PendingConfirmationCard, AwaitingOffersCard } from '@/components/history/status-cards';
import { HeroTicket } from '@/components/history/hero-ticket';
import { useUserProfile } from '@/hooks/use-user-profile';

/**
 * @component AwaitingOffersWrapper
 * @description THE INTELLIGENT RADAR (STERILIZED - SC-531)
 * Handles real-time offer counts and reverse radar matching for intents.
 * Protocol 88: Conditional activation based on trip existence.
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
    
    // 1. Offer Counter Pulse
    const offersQuery = useMemo(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'trips', trip.id, 'offers'));
    }, [firestore, trip.id]);
    const { data: offers } = useCollection(offersQuery);

    // 2. Reverse Radar Pulse (Matching Scheduled Trips)
    const radarQuery = useMemo(() => {
        if (!firestore) return null;
        // Search for Planned trips on same route/day with enough seats
        const startOfDay = new Date(trip.departureDate);
        startOfDay.setHours(0,0,0,0);
        const endOfDay = new Date(trip.departureDate);
        endOfDay.setHours(23,59,59,999);

        return query(
            collection(firestore, 'trips'),
            where('status', '==', 'Planned'),
            where('origin', '==', trip.origin),
            where('destination', '==', trip.destination),
            where('departureDate', '>=', startOfDay.toISOString()),
            where('departureDate', '<=', endOfDay.toISOString()),
            where('availableSeats', '>=', trip.passengers || 1)
        );
    }, [firestore, trip]);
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
 * @page HistoryPage
 * @description THE SOVEREIGN OPERATIONS ROOM (STERILIZED - SC-531)
 * Centralized viewing logic for all traveler engagements.
 */
export default function HistoryPage() {
  const { toast } = useToast();
  const { user, isUserLoading } = useUser();
  const { isEngaged, isLoading: isProfileLoading } = useUserProfile();
  const firestore = useFirestore();
  const functions = useFunctions();
  const router = useRouter();

  const [activeTripRequest, setActiveTripRequest] = useState<Trip | null>(null);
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

  const allBookingsQuery = useMemo(() => {
    if (!firestore || !user?.uid) return null;
    return query(
        collection(firestore, 'bookings'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc')
    );
  }, [firestore, user]);
  const { data: allBookings, isLoading: isBookingsLoading } = useCollection<Booking>(allBookingsQuery);

  const requestsQuery = useMemo(() => {
    if (!firestore || !user?.uid) return null;
    return query(
        collection(firestore, 'trips'), 
        where('userId', '==', user.uid),
        where('status', '==', 'Awaiting-Offers')
    );
  }, [firestore, user]);
  const { data: allRequests, isLoading: isRequestsLoading } = useCollection<Trip>(requestsQuery);

  const { confirmed, pendingConfirmation, pendingPayment } = useMemo(() => {
    const confirmedB: Booking[] = [], pendingConfirmB: Booking[] = [], pendingPaymentB: Booking[] = [];
    allBookings?.forEach(b => {
        if (b.status === 'Confirmed' || b.status === 'Completed' || b.status === 'Rated' || b.status === 'Cancelled') {
            if (b.status !== 'Cancelled') confirmedB.push(b);
        }
        else if (b.status === 'Pending-Carrier-Confirmation') pendingConfirmB.push(b);
        else if (b.status === 'Pending-Payment') pendingPaymentB.push(b);
    });
    return { confirmed: confirmedB, pendingConfirmation: pendingConfirmB, pendingPayment: pendingPaymentB };
  }, [allBookings]);

  const handleAcceptOffer = async (trip: Trip, offer: Offer) => {
    if (!firestore || !user) return;
    setIsProcessing(true);
    runTransaction(firestore, async (transaction) => {
        const tripRef = doc(firestore, 'trips', trip.id);
        const offerRef = doc(firestore, 'trips', trip.id, 'offers', offer.id);
        const bookingRef = doc(collection(firestore, 'bookings'));
        
        transaction.set(bookingRef, { 
            id: bookingRef.id,
            tripId: trip.id, 
            userId: user.uid,
            carrierId: offer.carrierId, 
            seats: trip.passengers || 1, 
            passengersDetails: trip.passengersDetails || [], 
            totalPrice: offer.price, 
            currency: offer.currency, 
            status: 'Pending-Carrier-Confirmation',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        });
        transaction.update(tripRef, { 
            status: 'Pending-Carrier-Confirmation', 
            acceptedOfferId: offer.id, 
            bookingIds: [bookingRef.id]
        });
        transaction.update(offerRef, { status: 'Accepted' });
    }).then(() => {
        toast({ title: "تم قبول العرض!", description: "بانتظار موافقة الناقل النهائية." });
        setActiveTripRequest(null);
        setIsProcessing(false);
    }).catch(() => {
        toast({ variant: 'destructive', title: 'خطأ', description: 'فشل قبول العرض.' });
        setIsProcessing(false);
    });
  };

  const handleConfirmPayment = async () => {
    if (!firestore || !selectedBookingForPayment) return;
    setIsConfirmingPayment(true);
    await runTransaction(firestore, async (transaction) => {
        const tripRef = doc(firestore, 'trips', selectedBookingForPayment.tripId);
        const bookingRef = doc(firestore, 'bookings', selectedBookingForPayment.id);
        const tripSnap = await transaction.get(tripRef);
        
        if (!tripSnap.exists()) throw new Error("الرحلة غير موجودة.");
        const available = tripSnap.data().availableSeats || 0;
        if (available < selectedBookingForPayment.seats) throw new Error("لم يتبق مقاعد كافية.");

        transaction.update(tripRef, { availableSeats: increment(-selectedBookingForPayment.seats), updatedAt: serverTimestamp() });
        transaction.update(bookingRef, { status: 'Confirmed', updatedAt: serverTimestamp(), consentTimestamp: serverTimestamp() });
    }).then(() => {
        toast({ title: "تم تأكيد الحجز!", description: "رحلة سعيدة." });
        setIsPaymentDialogOpen(false);
        setIsConfirmingPayment(false);
    }).catch((e) => {
        toast({ variant: "destructive", title: "فشل الدفع", description: e.message });
        setIsConfirmingPayment(false);
    });
  };

  const handleConfirmCancellation = async () => {
    if (!functions || !itemToCancel) return;
    setIsCancelling(true);
    try {
        const cancelFn = httpsCallable(functions, 'cancelBookingSovereign');
        await cancelFn({ bookingId: itemToCancel.booking.id, cancelledBy: 'traveler' });
        toast({ title: 'تم إلغاء الحجز سيادياً' });
        setIsCancellationDialogOpen(false);
        setItemToCancel(null);
    } catch (e: any) {
        toast({ variant: 'destructive', title: 'فشل الإلغاء', description: e.message });
    } finally {
        setIsCancelling(false);
    }
  };

  const handleWithdrawRequest = async (trip: Trip) => {
    if (!firestore) return;
    if (!confirm('هل أنت متأكد من رغبتك في سحب هذا الطلب من السوق؟ سيساعدنا هذا في إبقاء السوق منظماً.')) return;
    try {
        await deleteDoc(doc(firestore, 'trips', trip.id));
        toast({ title: "تم سحب الطلب بنجاح ✅", description: "لقد قمت بإزالة طلبك من السوق." });
    } catch {
        toast({ variant: "destructive", title: "فشل سحب الطلب" });
    }
  };

  const openChat = (booking: Booking, trip: Trip) => {
    setSelectedChatInfo({ id: booking.id, title: `رحلة مع ${trip.carrierName}`, otherPartyId: trip.carrierId });
    setIsChatOpen(true);
  };

  const ConfirmedTripWrapper = ({ booking }: { booking: Booking }) => {
    const tripRef = useMemo(() => firestore ? doc(firestore, 'trips', booking.tripId) : null, [booking.tripId]);
    const { data: trip } = useDoc<Trip>(tripRef);
    if (!trip) return <Skeleton className="h-48 w-full rounded-lg mb-4" />;
    return <HeroTicket 
        trip={trip} 
        booking={booking} 
        onRateTrip={(t) => { setSelectedTripForClosure(t); setIsRatingDialogOpen(true); }} 
        onCancelBooking={(t, b) => { setItemToCancel({trip: t, booking: b}); setIsCancellationDialogOpen(true); }} 
        onMessageCarrier={() => openChat(booking, trip)} 
    />;
  };

  const isLoading = isUserLoading || isProfileLoading || isBookingsLoading || isRequestsLoading;

  if (isLoading) return <AppLayout><div className="flex h-[70vh] items-center justify-center"><Skeleton className="h-12 w-12 rounded-full" /></div></AppLayout>;

  return (
    <AppLayout>
      <div className="w-full p-4 space-y-6 pb-24">
        {activeTripRequest ? (
            <OfferDecisionRoom 
                trip={activeTripRequest} 
                offers={[]} 
                onAcceptOffer={handleAcceptOffer} 
                isProcessing={isProcessing} 
                onBack={() => setActiveTripRequest(null)} 
            />
        ) : (
            <div className="space-y-6">
                <Card className="bg-card border-primary/50">
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle>غرفة عمليات الحجز</CardTitle>
                                <CardDescription>تابع كل طلباتك وحجوزاتك النشطة.</CardDescription>
                            </div>
                            {!isEngaged && (
                                <Button variant="outline" size="sm" onClick={() => router.push('/dashboard')}>
                                    <LayoutGrid className="ml-2 h-4 w-4" /> العودة للساحة
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                </Card>

                {/* State A: Awaiting Offers (Intents) with REVERSE RADAR WRAPPER */}
                {allRequests?.map(t => (
                    <AwaitingOffersWrapper 
                        key={t.id} 
                        trip={t} 
                        onClick={() => setActiveTripRequest(t)} 
                        onWithdraw={() => handleWithdrawRequest(t)} 
                    />
                ))}

                {/* State B: Pending Actions */}
                {pendingPayment.map(b => (
                    <PendingPaymentCard 
                        key={b.id} 
                        booking={b} 
                        onClick={() => { setSelectedBookingForPayment(b); setIsPaymentDialogOpen(true); }} 
                    />
                ))}
                {pendingConfirmation.map(b => (
                    <PendingConfirmationCard key={b.id} booking={b} />
                ))}

                {/* State C: Active/Confirmed Tickets */}
                {confirmed.map(b => (
                    <ConfirmedTripWrapper key={b.id} booking={b} />
                ))}

                {!isEngaged && confirmed.length === 0 && (
                    <div className="text-center py-16 text-muted-foreground border-2 border-dashed border-primary/50 rounded-lg">
                        <PackageOpen className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4"/>
                        <p className="font-bold">لا توجد حجوزات نشطة حالياً.</p>
                        <Button onClick={() => router.push('/dashboard')} className="mt-4">اذهب للوحة التحكم</Button>
                    </div>
                )}
            </div>
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-md border-t border-border p-2 z-50 shadow-up">
        <div className="container max-w-md mx-auto flex justify-around items-center">
            <Button variant="ghost" className="flex flex-col gap-1 h-auto py-3 px-6" onClick={() => router.push('/dashboard')}>
                <LayoutGrid className="h-6 w-6" />
                <span className="text-[10px] font-bold">الرئيسية</span>
            </Button>
            <Button variant="ghost" className="flex flex-col gap-1 h-auto py-3 px-6" onClick={() => router.push('/chats')}>
                <MessageSquare className="h-6 w-6" />
                <span className="text-[10px] font-bold">الدردشات</span>
            </Button>
        </div>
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
