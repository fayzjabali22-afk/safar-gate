'use client';

import { useState, useCallback, useMemo } from 'react';
import { useRouter, usePathname } from '@/i18n/routing';
import { useSearchParams } from 'next/navigation';
import { AppLayout } from '@/components/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { collection, query, where, doc } from 'firebase/firestore';
import type { Trip, Offer, Booking, UserProfile } from '@/lib/data';
import { PackageOpen, ArrowRight, ShieldCheck, Zap } from 'lucide-react';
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
import { useTranslations } from 'next-intl';

/**
 * @page HistoryPage
 * @description THE RECONSTRUCTED SOVEREIGN HUB (V21.2 - DIAMOND STERILIZED)
 * [SCR-090]: Resolved JSX dangling tags and enforced Structural Hygiene.
 */

const AwaitingOffersWrapper = ({ trip, onClick, onWithdraw }: { trip: Trip, onClick: () => void, onWithdraw: () => void }) => {
    const firestore = useFirestore();
    const offersQuery = useMemoFirebase(() => {
        if (!firestore || !trip?.id) return null;
        return query(collection(firestore, 'offers'), where('passengerIntentId', '==', trip.id));
    }, [firestore, trip?.id]);

    const { data: offers } = useCollection<Offer>(offersQuery);

    return (
        <AwaitingOffersCard
            trip={trip}
            offerCount={offers?.length || 0}
            offers={offers || []}
            onClick={onClick}
            onWithdraw={onWithdraw}
        />
    );
};

const ConfirmedTripWrapper = ({ booking, onRate, onCancel, onPrivateChat, onGroupChat }: any) => {
    const firestore = useFirestore();
    const tripRef = useMemoFirebase(() => firestore ? doc(firestore, 'trips', booking.tripId) : null, [firestore, booking.tripId]);
    const carrierRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', booking.carrierId) : null, [firestore, booking.carrierId]);

    const { data: trip } = useDoc<Trip>(tripRef);
    const { data: carrierProfile } = useDoc<UserProfile>(carrierRef);

    if (!trip) return <Skeleton className="h-64 w-full rounded-[2.5rem] mb-4 bg-primary/5" />;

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

export default function HistoryPage() {
    const { user } = useUser();
    const { profile, isEngaged, engagementType, activeEngagement, isLoading: isProfileLoading } = useUserProfile();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const t = useTranslations('history');
    const tr = useTranslations('chat');

    const {
        isProcessingOffer, isConfirmingPayment, isCancelling,
        handleAcceptOffer, handleConfirmPayment, handleConfirmCancellation, handleWithdrawRequest
    } = useHistoryOps(user);

    const showDecisionRoom = useMemo(() => searchParams.get('view') === 'decision', [searchParams]);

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
    const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
    const [pendingOfferAccept, setPendingOfferAccept] = useState<{ trip: Trip, offer: Offer } | null>(null);

    const activeBooking = useMemo(() => engagementType === 'BOOKING' ? activeEngagement?.data as Booking : null, [engagementType, activeEngagement]);
    const activeIntent = useMemo(() => (engagementType === 'INTENT' && activeEngagement) ? { ...activeEngagement.data, id: activeEngagement.id } as Trip : null, [engagementType, activeEngagement]);

    const onAcceptOfferCb = useCallback((t: Trip, o: Offer) => {
        setPendingOfferAccept({ trip: t, offer: o });
        setIsEmailDialogOpen(true);
    }, []);

    const handleEmailConfirm = useCallback(async (email: string) => {
        if (!pendingOfferAccept) return;
        setIsEmailDialogOpen(false);
        await handleAcceptOffer(pendingOfferAccept.trip, pendingOfferAccept.offer, () => setView('list'));
    }, [pendingOfferAccept, handleAcceptOffer, setView]);

    const onWithdrawCb = useCallback(() => activeIntent && handleWithdrawRequest(activeIntent.id), [activeIntent, handleWithdrawRequest]);
    const onConfirmPaymentCb = useCallback((receiptUrl?: string) => selectedBookingForPayment && handleConfirmPayment(selectedBookingForPayment, () => setIsPaymentDialogOpen(false)), [selectedBookingForPayment, handleConfirmPayment]);
    const onConfirmCancelCb = useCallback((reason: string) => itemToCancel && handleConfirmCancellation(itemToCancel.booking, reason, () => { setIsCancellationDialogOpen(false); setItemToCancel(null); }), [itemToCancel, handleConfirmCancellation]);

    if (isProfileLoading) return <div className="flex h-screen items-center justify-center bg-background"><Zap className="h-12 w-12 animate-spin text-primary" /></div>;

    return (
        <AppLayout profile={profile} user={user} isEngaged={isEngaged} engagementType={engagementType}>
            <div className="w-full p-4 space-y-6 pb-24 pt-16" dir="rtl">
                
                {/* Header Card: Sealed Structure */}
                <Card className="bg-card/50 backdrop-blur-xl border-primary/20 shadow-xl overflow-hidden relative rounded-[2.5rem]">
                    <div className="absolute top-0 right-0 w-1.5 h-full bg-primary" />
                    <CardHeader className="bg-muted/30">
                        <div className="flex justify-between items-center">
                            <div>
                                <CardTitle className="font-black text-xl flex items-center gap-2">
                                    <ShieldCheck className="h-6 w-6 text-primary" /> 
                                    {showDecisionRoom ? 'غرفة اتخاذ القرار' : 'غرفة العمليات'}
                                </CardTitle>
                                <CardDescription className="text-[10px] font-bold uppercase tracking-widest">
                                    {showDecisionRoom ? 'Sovereign Decision Room v1.5' : 'Operations Control'}
                                </CardDescription>
                            </div>
                            
                            {!isEngaged && !showDecisionRoom && (
                                <Button variant="outline" size="sm" onClick={() => router.push('/dashboard')} className="font-black gap-2 rounded-2xl border-primary/20 bg-primary/5 hover:bg-primary hover:text-black transition-all shadow-lg">
                                    <ArrowRight className="h-4 w-4" /> العودة للرادار
                                </Button>
                            )}
                            
                            {showDecisionRoom && (
                                <Button variant="ghost" size="sm" onClick={() => setView('list')} className="gap-2 font-black text-primary">
                                    <ArrowRight className="h-4 w-4" /> الرجوع للموجز
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                </Card>

                {/* Main Action Area: Isolated Siblings for Structural Integrity */}
                <LocalErrorBoundary fallbackTitle="تعثرت وحدة العمليات الميدانية">
                    <div className="space-y-6">
                        {engagementType === 'INTENT' && activeIntent && (
                            showDecisionRoom ? (
                                <OfferDecisionRoom 
                                    trip={activeIntent} 
                                    offers={[]} 
                                    onAcceptOffer={onAcceptOfferCb} 
                                    isProcessing={isProcessingOffer} 
                                    onBack={() => setView('list')} 
                                />
                            ) : (
                                <AwaitingOffersWrapper trip={activeIntent} onClick={() => setView('decision')} onWithdraw={onWithdrawCb} />
                            )
                        )}

                        {engagementType === 'BOOKING' && activeBooking && (
                            <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                                {activeBooking.status === 'Pending-Payment' && (
                                    <PendingPaymentCard booking={activeBooking} onClick={() => { setSelectedBookingForPayment(activeBooking); setIsPaymentDialogOpen(true); }} />
                                )}
                                {activeBooking.status === 'Pending-Carrier-Confirmation' && (
                                    <PendingConfirmationCard booking={activeBooking} />
                                )}
                                {(['Confirmed', 'Rated', 'Completed'].includes(activeBooking.status)) && (
                                    <ConfirmedTripWrapper
                                        booking={activeBooking}
                                        onRate={(t: any) => { setSelectedTripForClosure(t); setIsRatingDialogOpen(true); }}
                                        onCancel={(t: any, b: any) => { setItemToCancel({ trip: t, booking: b }); setIsCancellationDialogOpen(true); }}
                                        onPrivateChat={() => { setSelectedChatInfo({ id: activeBooking.id, title: tr('messWithCarrier'), otherPartyId: activeBooking.carrierId, chatType: "private" }); setIsChatOpen(true); }}
                                        onGroupChat={() => { setSelectedChatInfo({ id: activeBooking.tripId, title: tr('messGroupTrip'), chatType: "group" }); setIsChatOpen(true); }}
                                    />
                                )}
                            </div>
                        )}

                        {!isEngaged && (
                            <div className="text-center py-24 text-muted-foreground border-2 border-dashed border-primary/10 rounded-[3rem] bg-card/20 animate-in zoom-in-95 duration-500">
                                <PackageOpen className="mx-auto h-16 w-16 opacity-10 mb-4" />
                                <p className="font-black text-xl text-foreground/60">{t('empty.noBookings')}</p>
                                <Button onClick={() => router.push('/dashboard')} className="mt-8 font-black h-14 px-10 rounded-2xl shadow-lg">ابدأ رحلة جديدة الآن</Button>
                            </div>
                        )}
                    </div>
                </LocalErrorBoundary>

                {/* Footer Pulse */}
                <div className="flex flex-col items-center justify-center gap-2 pt-10 opacity-20">
                    <div className="h-px w-24 bg-primary" />
                    <p className="text-[8px] font-black uppercase tracking-[0.5em] text-muted-foreground">Sovereign Immune System Active • Protocol 16</p>
                </div>
            </div>

            {/* MODALS: Pure Logic Portals */}
            <RateTripDialog isOpen={isRatingDialogOpen} onOpenChange={setIsRatingDialogOpen} trip={selectedTripForClosure} onConfirm={() => { }} />
            <CancellationDialog isOpen={isCancellationDialogOpen} onOpenChange={setIsCancellationDialogOpen} isCancelling={isCancelling} onConfirm={onConfirmCancelCb} trip={itemToCancel?.trip} />
            {selectedChatInfo && (
                <ChatDialog 
                    isOpen={isChatOpen} 
                    onOpenChange={setIsChatOpen} 
                    bookingId={selectedChatInfo.id} 
                    otherPartyName={selectedChatInfo.title} 
                    otherPartyId={selectedChatInfo.otherPartyId} 
                    chatType={selectedChatInfo.chatType} 
                />
            )}
            {selectedBookingForPayment && (
                <BookingPaymentDialog 
                    isOpen={isPaymentDialogOpen} 
                    onOpenChange={setIsPaymentDialogOpen} 
                    trip={{} as Trip} 
                    booking={selectedBookingForPayment} 
                    onConfirm={onConfirmPaymentCb} 
                    isProcessing={isConfirmingPayment} 
                />
            )}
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
