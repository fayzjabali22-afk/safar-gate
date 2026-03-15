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
import { PackageOpen, ArrowRight, ShieldCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { doc, serverTimestamp, collection, query, where, runTransaction, limit, updateDoc, deleteDoc } from 'firebase/firestore';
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

// [P20] Sovereign Immune System: Importing the official error dictionary
import { getErrorMessage } from '@/lib/error-dictionary'; 

/**
 * @component AwaitingOffersWrapper
 * @description THE ARTERIAL MATCHER (RECTIFIED & STERILIZED)
 */
function AwaitingOffersWrapper({ trip, onClick, onWithdraw }: { trip: Trip, onClick: () => void, onWithdraw: () => void }) {
    const firestore = useFirestore();
    const offersQuery = useMemoFirebase(() => (firestore && trip?.id) ? query(collection(firestore, 'trips', trip.id, 'offers')) : null, [firestore, trip?.id]);
    const { data: offers } = useCollection<Offer>(offersQuery);

    const radarQuery = useMemoFirebase(() => {
        if (!firestore || !trip?.id) return null;
        const tripDateDay = trip.departureDate.split('T')[0];
        return query(
            collection(firestore, 'trips'),
            where('status', '==', 'Planned'),
            where('origin', '==', trip.origin),
            where('destination', '==', trip.destination),
            where('departureDate', '>=', tripDateDay),
            limit(10)
        );
    }, [firestore, trip?.id, trip?.origin, trip?.destination, trip?.departureDate]);

    const { data: matches } = useCollection(radarQuery);

    return (
        <AwaitingOffersCard
            trip={trip}
            offerCount={offers?.length || 0}
            offers={offers || []}
            matchingTripCount={matches?.length || 0}
            onClick={onClick}
            onWithdraw={onWithdraw}
        />
    );
}

/**
 * @component ConfirmedTripWrapper
 */
const ConfirmedTripWrapper = ({ booking, onRate, onCancel, onPrivateChat, onGroupChat }: any) => {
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
            onMessageCarrier={onPrivateChat}
            onMessageGroup={onGroupChat}
        />
    );
};

/**
 * @page HistoryPage
 * @description THE REINFORCED OPS ROOM (P20 ENFORCED)
 * [SC-905]: Rectified silent catch blocks to ensure criminal error visibility.
 */
export default function HistoryPage() {
    const { toast } = useToast();
    const { user } = useUser();
    const { profile, isEngaged, engagementType, activeEngagement, isLoading: isProfileLoading } = useUserProfile();
    const firestore = useFirestore();
    const functions = useFunctions();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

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
    const [selectedChatInfo, setSelectedChatInfo] = useState<{ id: string; title: string; otherPartyId?: string; chatType: "private" | "group" } | null>(null);
    const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
    const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
    const [selectedBookingForPayment, setSelectedBookingForPayment] = useState<Booking | null>(null);

    const activeBooking = engagementType === 'BOOKING' ? activeEngagement?.data as Booking : null;
    const activeIntent = engagementType === 'INTENT' ? activeEngagement?.data as Trip : null;

    const offersQuery = useMemoFirebase(() => (firestore && activeIntent?.id) ? query(collection(firestore, 'trips', activeIntent.id, 'offers')) : null, [firestore, activeIntent?.id]);
    const { data: offers } = useCollection<Offer>(offersQuery);

    const handleAcceptOffer = async (trip: Trip, offer: Offer) => {
        if (!firestore || !user) return;
        setIsProcessing(true);
        try {
            await runTransaction(firestore, async (transaction) => {
                const tripRef = doc(firestore, 'trips', trip.id);
                const offerRef = doc(firestore, 'trips', trip.id, 'offers', offer.id);
                const bookingRef = doc(collection(firestore, 'bookings'));
                
                transaction.update(tripRef, { 
                    status: 'Pending-Carrier-Confirmation', 
                    carrierId: offer.carrierId, 
                    price: offer.price, 
                    currency: offer.currency, 
                    acceptedOfferId: offer.id, 
                    updatedAt: serverTimestamp() 
                });
                
                transaction.update(offerRef, { status: 'Accepted' });
                
                transaction.set(bookingRef, { 
                    id: bookingRef.id, 
                    tripId: trip.id, 
                    userId: user.uid, 
                    carrierId: offer.carrierId, 
                    seats: trip.passengers || 1, 
                    status: 'Pending-Carrier-Confirmation', 
                    totalPrice: offer.price, 
                    currency: offer.currency, 
                    passengersDetails: trip.passengersDetails || [], 
                    createdAt: serverTimestamp(), 
                    updatedAt: serverTimestamp() 
                });
            });
            toast({ title: "تم قبول العرض بنجاح! 🎉" });
            setView('list');
        } catch (error: any) {
            // [P20] Criminalizing empty catch
            const errorMessage = getErrorMessage(error, "فشل قبول العرض");
            toast({ variant: "destructive", title: errorMessage });
        } finally {
            setIsProcessing(false);
        }
    };

    const handleConfirmPayment = async () => {
        if (!firestore || !selectedBookingForPayment) return;
        setIsConfirmingPayment(true);
        try {
            const bookingRef = doc(firestore, 'bookings', selectedBookingForPayment.id);
            await updateDoc(bookingRef, { status: 'Confirmed', updatedAt: serverTimestamp() });
            toast({ title: "تم تأكيد الحجز!" });
            setIsPaymentDialogOpen(false);
        } catch (error: any) {
            // [P20] Criminalizing empty catch
            const errorMessage = getErrorMessage(error, "فشل الدفع");
            toast({ variant: "destructive", title: errorMessage });
        } finally {
            setIsConfirmingPayment(false);
        }
    };

    const handleConfirmCancellation = async (reason: string) => {
        if (!firestore || !itemToCancel || !user || !functions) return;
        setIsCancelling(true);
        try {
            const cancelFn = httpsCallable(functions, 'cancelBookingSovereign');
            await cancelFn({ bookingId: itemToCancel.booking.id, reason, cancelledBy: 'traveler' });
            toast({ title: 'تم إلغاء الحجز بنجاح ✅' });
            setIsCancellationDialogOpen(false);
            setItemToCancel(null);
        } catch (error: any) {
            // [P20] Criminalizing empty catch
            const errorMessage = getErrorMessage(error, "فشل الإلغاء");
            toast({ variant: 'destructive', title: errorMessage });
        } finally {
            setIsCancelling(false);
        }
    };

    const handleWithdrawRequest = async (tripId: string) => {
        if (!firestore || !user) return;
        if (!confirm('هل أنت متأكد من رغبتك في سحب هذا الطلب؟')) return;
        try {
            await deleteDoc(doc(firestore, 'trips', tripId));
            await updateDoc(doc(firestore, 'users', user.uid), { activeIntentId: null });
            toast({ title: "تم سحب الطلب بنجاح" });
        } catch (error: any) {
            // [P20] Criminalizing empty catch
            const errorMessage = getErrorMessage(error, "فشل سحب الطلب");
            toast({ variant: "destructive", title: errorMessage });
        }
    };

    if (isProfileLoading) return <div className="flex h-[60vh] items-center justify-center font-black animate-pulse">جاري مزامنة الحقيقة...</div>;

    return (
        <AppLayout profile={profile} user={user} isEngaged={isEngaged} engagementType={engagementType}>
            <div className="w-full p-4 space-y-6 pb-24" dir="rtl">
                <Card className="bg-card/50 border-primary/20 shadow-xl overflow-hidden relative">
                    <div className="absolute top-0 right-0 w-1 h-full bg-primary" />
                    <CardHeader className="bg-muted/30">
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle className="font-black text-xl flex items-center gap-2">
                                    <ShieldCheck className="h-6 w-6 text-primary" />
                                    {showDecisionRoom ? 'غرفة اتخاذ القرار' : 'غرفة عمليات الحجز'}
                                </CardTitle>
                                <CardDescription className="text-xs font-bold">{showDecisionRoom ? 'قارن بين العروض المتاحة واختر الأفضل.' : 'إدارة النبض التشغيلي لطلباتك.'}</CardDescription>
                            </div>
                            {!isEngaged && !showDecisionRoom && (
                                <Button variant="outline" size="sm" onClick={() => router.push('/dashboard')} className="font-black gap-2">
                                    <ArrowRight className="h-4 w-4" /> العودة للساحة
                                </Button>
                            )}
                            {showDecisionRoom && (
                                <Button variant="ghost" size="sm" onClick={() => setView('list')} className="gap-2 font-black">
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
                                <OfferDecisionRoom trip={activeIntent} offers={offers || []} onAcceptOffer={handleAcceptOffer} isProcessing={isProcessing} onBack={() => setView('list')} />
                            ) : (
                                <AwaitingOffersWrapper trip={activeIntent} onClick={() => setView('decision')} onWithdraw={() => handleWithdrawRequest(activeIntent.id)} />
                            )}
                        </>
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

            <RateTripDialog isOpen={isRatingDialogOpen} onOpenChange={setIsRatingDialogOpen} trip={selectedTripForClosure} onConfirm={() => {}} />
            <CancellationDialog isOpen={isCancellationDialogOpen} onOpenChange={setIsCancellationDialogOpen} isCancelling={isCancelling} onConfirm={handleConfirmCancellation} trip={itemToCancel?.trip} />
            {selectedChatInfo && <ChatDialog isOpen={isChatOpen} onOpenChange={setIsChatOpen} bookingId={selectedChatInfo.id} otherPartyName={selectedChatInfo.title} otherPartyId={selectedChatInfo.otherPartyId} chatType={selectedChatInfo.chatType} />}
            {selectedBookingForPayment && <BookingPaymentDialog isOpen={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen} trip={{} as Trip} booking={selectedBookingForPayment} onConfirm={handleConfirmPayment} isProcessing={isConfirmingPayment} />}
        </AppLayout>
    );
}
