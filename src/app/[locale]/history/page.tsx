// 'use client';

// import { useState, useCallback } from 'react';
// import { useRouter, usePathname } from '@/i18n/routing';
// import { useSearchParams } from 'next/navigation';
// import { AppLayout } from '@/components/app-layout';
// import { Button } from '@/components/ui/button';
// import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
// import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase';
// import { Skeleton } from '@/components/ui/skeleton';
// import { collection, query, where, limit, doc } from 'firebase/firestore';
// import type { Trip, Offer, Booking, UserProfile } from '@/lib/data';
// import { PackageOpen, ArrowRight, ShieldCheck } from 'lucide-react';
// import { OfferDecisionRoom } from '@/components/offer-decision-room';
// import { RateTripDialog } from '@/components/trip-closure/rate-trip-dialog';
// import { CancellationDialog } from '@/components/booking/cancellation-dialog';
// import { ChatDialog } from '@/components/chat/chat-dialog';
// import { BookingPaymentDialog } from '@/components/booking/booking-payment-dialog';
// import { PendingPaymentCard, PendingConfirmationCard, AwaitingOffersCard } from '@/components/history/status-cards';
// import { HeroTicket } from '@/components/history/hero-ticket';
// import { useUserProfile } from '@/hooks/use-user-profile';
// import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
// import { EmailConfirmDialog } from '@/components/booking/email-confirm-dialog';
// // [P18 & P16] Sovereign Fission: Injecting the logic brain
// import { useHistoryOps } from '@/hooks/use-history-ops';

// /**
//  * @component AwaitingOffersWrapper
//  * @description P18: Dumb UI Component. Logic handled securely.
//  */
// function AwaitingOffersWrapper({ trip, onClick, onWithdraw }: { trip: Trip, onClick: () => void, onWithdraw: () => void }) {
//     const firestore = useFirestore();

//     const offersQuery = useMemoFirebase(() => {
//         if (!firestore || !trip?.id) return null;
//         return query(
//             collection(firestore, 'offers'),
//             where('passengerIntentId', '==', trip.id)
//         );
//     }, [firestore, trip?.id]);// const offersQuery = useMemoFirebase(() => (firestore && trip?.id) ? query(collection(firestore, 'trips', trip.id, 'offers')) : null, [firestore, trip?.id]);
//     const { data: offers } = useCollection<Offer>(offersQuery);
//     console.log('[Offers] query result:', offers, 'intentId:', trip?.id);
//     // const radarQuery = useMemoFirebase(() => {
//     //     if (!firestore || !trip?.id) return null;
//     //     const tripDateDay = trip.departureDate.split('T')[0];
//     //     return query(
//     //         collection(firestore, 'trips'),
//     //         where('status', '==', 'Planned'),
//     //         where('origin', '==', trip.origin),
//     //         where('destination', '==', trip.destination),
//     //         where('departureDate', '>=', tripDateDay),
//     //         limit(10)
//     //     );
//     // }, [firestore, trip?.id, trip?.origin, trip?.destination, trip?.departureDate]);
//     const radarQuery = useMemoFirebase(() => {
//         if (!firestore || !trip?.id || !trip?.origin) return null;
//         // ✅ أضف null check
//         return null; // مؤقتاً
//     }, [firestore, trip?.id]);
//     const { data: matches } = useCollection(radarQuery);

//     return (
//         <AwaitingOffersCard trip={trip} offerCount={offers?.length || 0} offers={offers || []} matchingTripCount={matches?.length || 0} onClick={onClick} onWithdraw={onWithdraw} />
//     );
// }

// /**
//  * @component ConfirmedTripWrapper
//  * @description P18: Dumb UI Component.
//  */
// const ConfirmedTripWrapper = ({ booking, onRate, onCancel, onPrivateChat, onGroupChat }: any) => {
//     const firestore = useFirestore();
//     const tripRef = useMemoFirebase(() => firestore ? doc(firestore, 'trips', booking.tripId) : null, [firestore, booking.tripId]);
//     const { data: trip } = useDoc<Trip>(tripRef);
//     const carrierRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', booking.carrierId) : null, [firestore, booking.carrierId]);
//     const { data: carrierProfile } = useDoc<UserProfile>(carrierRef);

//     if (!trip) return <Skeleton className="h-48 w-full rounded-lg mb-4" />;

//     return <HeroTicket trip={trip} booking={booking} carrierProfile={carrierProfile} onRateTrip={onRate} onCancelBooking={onCancel} onMessageCarrier={onPrivateChat} onMessageGroup={onGroupChat} />;
// };

// /**
//  * @page HistoryPage
//  * @description THE REINFORCED OPS ROOM (P16 & P18 ENFORCED)
//  */
// export default function HistoryPage() {
//     const { user } = useUser();
//     const { profile, isEngaged, engagementType, activeEngagement, isLoading: isProfileLoading } = useUserProfile();
//     const firestore = useFirestore();
//     const router = useRouter();
//     const pathname = usePathname();
//     const searchParams = useSearchParams();

//     // [P18] Connecting the Brain
//     const {
//         isProcessingOffer, isConfirmingPayment, isCancelling,
//         handleAcceptOffer, handleConfirmPayment, handleConfirmCancellation, handleWithdrawRequest
//     } = useHistoryOps(user);

//     const showDecisionRoom = searchParams.get('view') === 'decision';

//     // [P16] Performance Hygiene: useCallback to prevent unnecessary re-renders of children
//     const setView = useCallback((view: 'list' | 'decision') => {
//         const params = new URLSearchParams(searchParams.toString());
//         if (view === 'decision') params.set('view', 'decision');
//         else params.delete('view');
//         router.replace(`${pathname}?${params.toString()}`);
//     }, [searchParams, pathname, router]);

//     const [isRatingDialogOpen, setIsRatingDialogOpen] = useState(false);
//     const [selectedTripForClosure, setSelectedTripForClosure] = useState<Trip | null>(null);
//     const [isCancellationDialogOpen, setIsCancellationDialogOpen] = useState(false);
//     const [itemToCancel, setItemToCancel] = useState<{ trip: Trip, booking: Booking } | null>(null);
//     const [isChatOpen, setIsChatOpen] = useState(false);
//     const [selectedChatInfo, setSelectedChatInfo] = useState<{ id: string; title: string; otherPartyId?: string; chatType: "private" | "group" } | null>(null);
//     const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
//     const [selectedBookingForPayment, setSelectedBookingForPayment] = useState<Booking | null>(null);

//     const activeBooking = engagementType === 'BOOKING' ? activeEngagement?.data as Booking : null;
//     // const activeIntent = engagementType === 'INTENT' ? activeEngagement?.data as Trip : null;
//     const activeIntent = engagementType === 'INTENT' && activeEngagement
//         ? { ...activeEngagement.data, id: activeEngagement.id } as Trip
//         : null;
//     console.log('[History] engagementType:', engagementType, 'activeIntent:', activeIntent?.id);

//     // const offersQuery = useMemoFirebase(() => (firestore && activeIntent?.id) ? query(collection(firestore, 'trips', activeIntent.id, 'offers')) : null, [firestore, activeIntent?.id]);
//     const offersQuery = useMemoFirebase(() => {
//         if (!firestore || !activeIntent?.id) return null;
//         return query(
//             collection(firestore, 'offers'),
//             where('passengerIntentId', '==', activeIntent.id)
//         );
//     }, [firestore, activeIntent?.id]);
//     const { data: offers } = useCollection<Offer>(offersQuery);

//     // [P16] Performance Hygiene: Wrapping handlers passed to children
//     const onAcceptOfferCb = useCallback((t: Trip, o: Offer) => handleAcceptOffer(t, o, () => setView('list')), [handleAcceptOffer, setView]);
//     const onWithdrawCb = useCallback(() => activeIntent && handleWithdrawRequest(activeIntent.id), [activeIntent, handleWithdrawRequest]);
//     const onConfirmPaymentCb = useCallback(() => selectedBookingForPayment && handleConfirmPayment(selectedBookingForPayment, () => setIsPaymentDialogOpen(false)), [selectedBookingForPayment, handleConfirmPayment]);
//     const onConfirmCancelCb = useCallback((reason: string) => itemToCancel && handleConfirmCancellation(itemToCancel.booking, reason, () => { setIsCancellationDialogOpen(false); setItemToCancel(null); }), [itemToCancel, handleConfirmCancellation]);

//     if (isProfileLoading) return <div className="flex h-[60vh] items-center justify-center font-black animate-pulse">جاري مزامنة الحقيقة...</div>;

//     return (
//         <AppLayout profile={profile} user={user} isEngaged={isEngaged} engagementType={engagementType}>
//             <div className="w-full p-4 space-y-6 pb-24" dir="rtl">
//                 <Card className="bg-card/50 border-primary/20 shadow-xl overflow-hidden relative">
//                     <div className="absolute top-0 right-0 w-1 h-full bg-primary" />
//                     <CardHeader className="bg-muted/30">
//                         <div className="flex justify-between items-center">
//                             <div>
//                                 <CardTitle className="font-black text-xl flex items-center gap-2"><ShieldCheck className="h-6 w-6 text-primary" /> {showDecisionRoom ? 'غرفة اتخاذ القرار' : 'غرفة عمليات الحجز'}</CardTitle>
//                                 <CardDescription className="text-xs font-bold">{showDecisionRoom ? 'قارن بين العروض المتاحة واختر الأفضل.' : 'إدارة النبض التشغيلي لطلباتك.'}</CardDescription>
//                             </div>
//                             {!isEngaged && !showDecisionRoom && <Button variant="outline" size="sm" onClick={() => router.push('/dashboard')} className="font-black gap-2"><ArrowRight className="h-4 w-4" /> العودة للساحة</Button>}
//                             {showDecisionRoom && <Button variant="ghost" size="sm" onClick={() => setView('list')} className="gap-2 font-black"><ArrowRight className="h-4 w-4" /> رجوع للموجز</Button>}
//                         </div>
//                     </CardHeader>
//                 </Card>

//                 <LocalErrorBoundary fallbackTitle="تعثرت وحدة العمليات">
//                     {engagementType === 'INTENT' && activeIntent && (
//                         showDecisionRoom ?
//                             <OfferDecisionRoom trip={activeIntent} offers={offers || []} onAcceptOffer={onAcceptOfferCb} isProcessing={isProcessingOffer} onBack={() => setView('list')} /> :
//                             <AwaitingOffersWrapper trip={activeIntent} onClick={() => setView('decision')} onWithdraw={onWithdrawCb} />
//                     )}

//                     {engagementType === 'BOOKING' && activeBooking && (
//                         <>
//                             {activeBooking.status === 'Pending-Payment' && <PendingPaymentCard booking={activeBooking} onClick={() => { setSelectedBookingForPayment(activeBooking); setIsPaymentDialogOpen(true); }} />}
//                             {activeBooking.status === 'Pending-Carrier-Confirmation' && <PendingConfirmationCard booking={activeBooking} />}
//                             {(['Confirmed', 'Rated', 'Completed'].includes(activeBooking.status)) && (
//                                 <ConfirmedTripWrapper
//                                     booking={activeBooking}
//                                     onRate={(t: any) => { setSelectedTripForClosure(t); setIsRatingDialogOpen(true); }}
//                                     onCancel={(t: any, b: any) => { setItemToCancel({ trip: t, booking: b }); setIsCancellationDialogOpen(true); }}
//                                     onPrivateChat={() => { setSelectedChatInfo({ id: activeBooking.id, title: "الدردشة مع الناقل", otherPartyId: activeBooking.carrierId, chatType: "private" }); setIsChatOpen(true); }}
//                                     onGroupChat={() => { setSelectedChatInfo({ id: activeBooking.tripId, title: "جروب الرحلة", chatType: "group" }); setIsChatOpen(true); }}
//                                 />
//                             )}
//                         </>
//                     )}

//                     {!isEngaged && (
//                         <div className="text-center py-20 text-muted-foreground border-2 border-dashed border-primary/10 rounded-[2.5rem] bg-card/20">
//                             <PackageOpen className="mx-auto h-16 w-16 opacity-10 mb-4" />
//                             <p className="font-black text-lg">لا توجد حجوزات نشطة</p>
//                             <Button onClick={() => router.push('/dashboard')} className="mt-6 font-black h-12 px-8">ابدأ رحلة جديدة الآن</Button>
//                         </div>
//                     )}
//                 </LocalErrorBoundary>
//             </div>

//             <RateTripDialog isOpen={isRatingDialogOpen} onOpenChange={setIsRatingDialogOpen} trip={selectedTripForClosure} onConfirm={() => { }} />
//             <CancellationDialog isOpen={isCancellationDialogOpen} onOpenChange={setIsCancellationDialogOpen} isCancelling={isCancelling} onConfirm={onConfirmCancelCb} trip={itemToCancel?.trip} />
//             {selectedChatInfo && <ChatDialog isOpen={isChatOpen} onOpenChange={setIsChatOpen} bookingId={selectedChatInfo.id} otherPartyName={selectedChatInfo.title} otherPartyId={selectedChatInfo.otherPartyId} chatType={selectedChatInfo.chatType} />}
//             {selectedBookingForPayment && <BookingPaymentDialog isOpen={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen} trip={{} as Trip} booking={selectedBookingForPayment} onConfirm={onConfirmPaymentCb} isProcessing={isConfirmingPayment} />}
//         </AppLayout>
//     );
// }
'use client';

import { useState, useCallback } from 'react';
import { useRouter, usePathname } from '@/i18n/routing';
import { useSearchParams } from 'next/navigation';
import { AppLayout } from '@/components/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { collection, query, where, limit, doc } from 'firebase/firestore';
import type { Trip, Offer, Booking, UserProfile } from '@/lib/data';
import { PackageOpen, ArrowRight, ShieldCheck } from 'lucide-react';
import { OfferDecisionRoom } from '@/components/offer-decision-room';
import { RateTripDialog } from '@/components/trip-closure/rate-trip-dialog';
import { CancellationDialog } from '@/components/booking/cancellation-dialog';
import { ChatDialog } from '@/components/chat/chat-dialog';
import { BookingPaymentDialog } from '@/components/booking/booking-payment-dialog';
import { PendingPaymentCard, PendingConfirmationCard, AwaitingOffersCard } from '@/components/history/status-cards';
import { HeroTicket } from '@/components/history/hero-ticket';
import { useUserProfile } from '@/hooks/use-user-profile';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { EmailConfirmDialog } from '@/components/booking/email-confirm-dialog';
import { useHistoryOps } from '@/hooks/use-history-ops';

function AwaitingOffersWrapper({ trip, onClick, onWithdraw }: { trip: Trip, onClick: () => void, onWithdraw: () => void }) {
    const firestore = useFirestore();

    const offersQuery = useMemoFirebase(() => {
        if (!firestore || !trip?.id) return null;
        return query(
            collection(firestore, 'offers'),
            where('passengerIntentId', '==', trip.id)
        );
    }, [firestore, trip?.id]);

    const { data: offers } = useCollection<Offer>(offersQuery);

    const radarQuery = useMemoFirebase(() => {
        if (!firestore || !trip?.id || !trip?.origin) return null;
        return null;
    }, [firestore, trip?.id]);

    const { data: matches } = useCollection(radarQuery);

    return (
        <AwaitingOffersCard trip={trip} offerCount={offers?.length || 0} offers={offers || []} matchingTripCount={matches?.length || 0} onClick={onClick} onWithdraw={onWithdraw} />
    );
}

const ConfirmedTripWrapper = ({ booking, onRate, onCancel, onPrivateChat, onGroupChat }: any) => {
    const firestore = useFirestore();
    const tripRef = useMemoFirebase(() => firestore ? doc(firestore, 'trips', booking.tripId) : null, [firestore, booking.tripId]);
    const { data: trip } = useDoc<Trip>(tripRef);
    const carrierRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', booking.carrierId) : null, [firestore, booking.carrierId]);
    const { data: carrierProfile } = useDoc<UserProfile>(carrierRef);

    if (!trip) return <Skeleton className="h-48 w-full rounded-lg mb-4" />;

    return <HeroTicket trip={trip} booking={booking} carrierProfile={carrierProfile} onRateTrip={onRate} onCancelBooking={onCancel} onMessageCarrier={onPrivateChat} onMessageGroup={onGroupChat} />;
};

export default function HistoryPage() {
    const { user } = useUser();
    const { profile, isEngaged, engagementType, activeEngagement, isLoading: isProfileLoading } = useUserProfile();
    const firestore = useFirestore();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const {
        isProcessingOffer, isConfirmingPayment, isCancelling,
        handleAcceptOffer, handleConfirmPayment, handleConfirmCancellation, handleWithdrawRequest
    } = useHistoryOps(user);

    const showDecisionRoom = searchParams.get('view') === 'decision';

    const setView = useCallback((view: 'list' | 'decision') => {
        const params = new URLSearchParams(searchParams.toString());
        if (view === 'decision') params.set('view', 'decision');
        else params.delete('view');
        router.replace(`${pathname}?${params.toString()}`);
    }, [searchParams, pathname, router]);

    const [isRatingDialogOpen, setIsRatingDialogOpen] = useState(false);
    const [selectedTripForClosure, setSelectedTripForClosure] = useState<Trip | null>(null);
    const [isCancellationDialogOpen, setIsCancellationDialogOpen] = useState(false);
    const [itemToCancel, setItemToCancel] = useState<{ trip: Trip, booking: Booking } | null>(null);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [selectedChatInfo, setSelectedChatInfo] = useState<{ id: string; title: string; otherPartyId?: string; chatType: "private" | "group" } | null>(null);
    const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
    const [selectedBookingForPayment, setSelectedBookingForPayment] = useState<Booking | null>(null);

    // ✅ Email Dialog State
    const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
    const [pendingOfferAccept, setPendingOfferAccept] = useState<{ trip: Trip, offer: Offer } | null>(null);

    const activeBooking = engagementType === 'BOOKING' ? activeEngagement?.data as Booking : null;
    const activeIntent = engagementType === 'INTENT' && activeEngagement
        ? { ...activeEngagement.data, id: activeEngagement.id } as Trip
        : null;

    const offersQuery = useMemoFirebase(() => {
        if (!firestore || !activeIntent?.id) return null;
        return query(
            collection(firestore, 'offers'),
            where('passengerIntentId', '==', activeIntent.id)
        );
    }, [firestore, activeIntent?.id]);

    const { data: offers } = useCollection<Offer>(offersQuery);

    // ✅ عدّلنا onAcceptOfferCb عشان يفتح Email Dialog الأول
    const onAcceptOfferCb = useCallback((t: Trip, o: Offer) => {
        setPendingOfferAccept({ trip: t, offer: o });
        setIsEmailDialogOpen(true);
    }, []);

    // ✅ لما يأكد الإيميل نكمل قبول العرض
    const handleEmailConfirm = useCallback(async (email: string) => {
        if (!pendingOfferAccept) return;
        setIsEmailDialogOpen(false);
        await handleAcceptOffer(
            pendingOfferAccept.trip,
            pendingOfferAccept.offer,
            () => {
                // ✅ افتح Payment Dialog بدل setView('list')
                setSelectedBookingForPayment({
                    id: '', // هيتحدد من الـ activeBooking
                    tripId: pendingOfferAccept.trip.id,
                    userId: user?.uid || '',
                    carrierId: pendingOfferAccept.offer.carrierId,
                    seats: pendingOfferAccept.trip.passengers || 1,
                    status: 'Pending-Payment',
                    totalPrice: pendingOfferAccept.offer.price,
                    currency: pendingOfferAccept.offer.currency || 'JOD',
                    passengersDetails: pendingOfferAccept.trip.passengersDetails || [],
                } as Booking);
                setIsPaymentDialogOpen(true);
            }
            // () => setView('list')
        );
        // console.log('[Email] سيتم إرسال تأكيد على:', email);
    }, [pendingOfferAccept, handleAcceptOffer, setView]);

    const onWithdrawCb = useCallback(() => activeIntent && handleWithdrawRequest(activeIntent.id), [activeIntent, handleWithdrawRequest]);
    const onConfirmPaymentCb = useCallback(() => selectedBookingForPayment && handleConfirmPayment(selectedBookingForPayment, () => setIsPaymentDialogOpen(false)), [selectedBookingForPayment, handleConfirmPayment]);
    const onConfirmCancelCb = useCallback((reason: string) => itemToCancel && handleConfirmCancellation(itemToCancel.booking, reason, () => { setIsCancellationDialogOpen(false); setItemToCancel(null); }), [itemToCancel, handleConfirmCancellation]);

    if (isProfileLoading) return <div className="flex h-[60vh] items-center justify-center font-black animate-pulse">جاري مزامنة الحقيقة...</div>;

    return (
        <AppLayout profile={profile} user={user} isEngaged={isEngaged} engagementType={engagementType}>
            <div className="w-full p-4 space-y-6 pb-24" dir="rtl">
                <Card className="bg-card/50 border-primary/20 shadow-xl overflow-hidden relative">
                    <div className="absolute top-0 right-0 w-1 h-full bg-primary" />
                    <CardHeader className="bg-muted/30">
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle className="font-black text-xl flex items-center gap-2"><ShieldCheck className="h-6 w-6 text-primary" /> {showDecisionRoom ? 'غرفة اتخاذ القرار' : 'غرفة عمليات الحجز'}</CardTitle>
                                <CardDescription className="text-xs font-bold">{showDecisionRoom ? 'قارن بين العروض المتاحة واختر الأفضل.' : 'إدارة النبض التشغيلي لطلباتك.'}</CardDescription>
                            </div>
                            {!isEngaged && !showDecisionRoom && <Button variant="outline" size="sm" onClick={() => router.push('/dashboard')} className="font-black gap-2"><ArrowRight className="h-4 w-4" /> العودة للساحة</Button>}
                            {showDecisionRoom && <Button variant="ghost" size="sm" onClick={() => setView('list')} className="gap-2 font-black"><ArrowRight className="h-4 w-4" /> رجوع للموجز</Button>}
                        </div>
                    </CardHeader>
                </Card>

                <LocalErrorBoundary fallbackTitle="تعثرت وحدة العمليات">
                    {engagementType === 'INTENT' && activeIntent && (
                        showDecisionRoom ?
                            <OfferDecisionRoom trip={activeIntent} offers={offers || []} onAcceptOffer={onAcceptOfferCb} isProcessing={isProcessingOffer} onBack={() => setView('list')} /> :
                            <AwaitingOffersWrapper trip={activeIntent} onClick={() => setView('decision')} onWithdraw={onWithdrawCb} />
                    )}

                    {engagementType === 'BOOKING' && activeBooking && (
                        <>
                            {activeBooking.status === 'Pending-Payment' && <PendingPaymentCard booking={activeBooking} onClick={() => { setSelectedBookingForPayment(activeBooking); setIsPaymentDialogOpen(true); }} />}
                            {activeBooking.status === 'Pending-Carrier-Confirmation' && <PendingConfirmationCard booking={activeBooking} />}
                            {(['Confirmed', 'Rated', 'Completed'].includes(activeBooking.status)) && (
                                <ConfirmedTripWrapper
                                    booking={activeBooking}
                                    onRate={(t: any) => { setSelectedTripForClosure(t); setIsRatingDialogOpen(true); }}
                                    onCancel={(t: any, b: any) => { setItemToCancel({ trip: t, booking: b }); setIsCancellationDialogOpen(true); }}
                                    onPrivateChat={() => { setSelectedChatInfo({ id: activeBooking.id, title: "الدردشة مع الناقل", otherPartyId: activeBooking.carrierId, chatType: "private" }); setIsChatOpen(true); }}
                                    onGroupChat={() => { setSelectedChatInfo({ id: activeBooking.tripId, title: "جروب الرحلة", chatType: "group" }); setIsChatOpen(true); }}
                                />
                            )}
                        </>
                    )}

                    {!isEngaged && (
                        <div className="text-center py-20 text-muted-foreground border-2 border-dashed border-primary/10 rounded-[2.5rem] bg-card/20">
                            <PackageOpen className="mx-auto h-16 w-16 opacity-10 mb-4" />
                            <p className="font-black text-lg">لا توجد حجوزات نشطة</p>
                            <Button onClick={() => router.push('/dashboard')} className="mt-6 font-black h-12 px-8">ابدأ رحلة جديدة الآن</Button>
                        </div>
                    )}
                </LocalErrorBoundary>
            </div>

            <RateTripDialog isOpen={isRatingDialogOpen} onOpenChange={setIsRatingDialogOpen} trip={selectedTripForClosure} onConfirm={() => { }} />
            <CancellationDialog isOpen={isCancellationDialogOpen} onOpenChange={setIsCancellationDialogOpen} isCancelling={isCancelling} onConfirm={onConfirmCancelCb} trip={itemToCancel?.trip} />
            {selectedChatInfo && <ChatDialog isOpen={isChatOpen} onOpenChange={setIsChatOpen} bookingId={selectedChatInfo.id} otherPartyName={selectedChatInfo.title} otherPartyId={selectedChatInfo.otherPartyId} chatType={selectedChatInfo.chatType} />}
            {selectedBookingForPayment && <BookingPaymentDialog isOpen={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen} trip={{} as Trip} booking={selectedBookingForPayment} onConfirm={onConfirmPaymentCb} isProcessing={isConfirmingPayment} />}

            {/* ✅ Email Confirm Dialog */}
            {pendingOfferAccept && (
                <EmailConfirmDialog
                    isOpen={isEmailDialogOpen}
                    onClose={() => setIsEmailDialogOpen(false)}
                    onConfirm={handleEmailConfirm}
                    trip={pendingOfferAccept.trip}
                />
            )}
        </AppLayout>
    );
}