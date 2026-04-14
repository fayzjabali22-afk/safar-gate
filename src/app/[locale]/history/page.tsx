'use client';

import { useState, useCallback, useMemo } from 'react';
import { useRouter, usePathname } from '@/i18n/routing';
import { useSearchParams } from 'next/navigation';
import { AppLayout } from '@/components/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { collection, query, where, doc } from 'firebase/firestore';
import type { Trip, Offer, Booking, UserProfile } from '@/lib/data';
import { PackageOpen, ArrowRight, ShieldCheck, Zap, Activity } from 'lucide-react';
import { OfferDecisionRoom } from '@/components/offer-decision-room';
import { RateTripDialog } from '@/components/trip-closure/rate-trip-dialog';
import { CancellationDialog } from '@/components/booking/cancellation-dialog';
import { ChatDialog } from '@/components/chat/chat-dialog';
import { BookingPaymentDialog } from '@/components/booking/booking-payment-dialog';
import { PendingPaymentCard, PendingConfirmationCard, AwaitingOffersCard, PendingVerificationCard } from '@/components/history/status-cards';
import { HeroTicket } from '@/components/history/hero-ticket';
import { useUserProfile } from '@/hooks/use-user-profile';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { EmailConfirmDialog } from '@/components/booking/email-confirm-dialog';
import { useHistoryOps } from '@/hooks/use-history-ops';
import { cn } from '@/lib/utils';

/**
 * @page HistoryPage
 * @description THE RECONSTRUCTED SOVEREIGN HUB (V20.0 - LUXURY EDITION)
 * [SCR-066]: Fully harmonized with the Deep Burgundy & Radiant Gold palette.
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
    const onConfirmPaymentCb = useCallback(() => selectedBookingForPayment && handleConfirmPayment(selectedBookingForPayment, () => setIsPaymentDialogOpen(false)), [selectedBookingForPayment, handleConfirmPayment]);
    const onConfirmCancelCb = useCallback((reason: string) => itemToCancel && handleConfirmCancellation(itemToCancel.booking, reason, () => { setIsCancellationDialogOpen(false); setItemToCancel(null); }), [itemToCancel, handleConfirmCancellation]);

    if (isProfileLoading) return <div className="flex h-screen items-center justify-center bg-background"><Zap className="h-12 w-12 animate-spin text-primary" /></div>;

    return (
        <AppLayout profile={profile} user={user} isEngaged={isEngaged} engagementType={engagementType}>
            <div className="max-w-2xl mx-auto p-4 space-y-8 pb-32 animate-in fade-in duration-1000" dir="rtl">
                
                {/* Header Section */}
                <header className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-3xl font-black tracking-tighter text-foreground italic uppercase">
                                {showDecisionRoom ? 'غرفة القرار' : 'العمليات النشطة'}
                            </h1>
                            <div className="flex items-center gap-2 mt-1">
                                <ShieldCheck className="h-4 w-4 text-primary animate-pulse" />
                                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Sovereign Command Hub v2.0</span>
                            </div>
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
                </header>

                {/* Main Action Area */}
                <LocalErrorBoundary fallbackTitle="تعثرت وحدة العمليات الميدانية">
                    <div className="space-y-6">
                        {engagementType === 'INTENT' && activeIntent && (
                            showDecisionRoom ?
                                <OfferDecisionRoom trip={activeIntent} offers={[]} onAcceptOffer={onAcceptOfferCb} isProcessing={isProcessingOffer} onBack={() => setView('list')} /> :
                                <AwaitingOffersWrapper trip={activeIntent} onClick={() => setView('decision')} onWithdraw={onWithdrawCb} />
                        )}

                        {engagementType === 'BOOKING' && activeBooking && (
                            <div className="animate-in fade-in slide-in-from-bottom-10 duration-1000">
                                {activeBooking.status === 'Pending-Payment' && (
                                    <PendingPaymentCard 
                                        booking={activeBooking} 
                                        onClick={() => { setSelectedBookingForPayment(activeBooking); setIsPaymentDialogOpen(true); }} 
                                    />
                                )}
                                
                                {activeBooking.status === 'Pending-Payment-Verification' && (
                                    <div className="space-y-6">
                                        <PendingVerificationCard booking={activeBooking} />
                                        <ConfirmedTripWrapper
                                            booking={activeBooking}
                                            onRate={(t: any) => { setSelectedTripForClosure(t); setIsRatingDialogOpen(true); }}
                                            onCancel={(t: any, b: any) => { setItemToCancel({ trip: t, booking: b }); setIsCancellationDialogOpen(true); }}
                                            onPrivateChat={() => { setSelectedChatInfo({ id: activeBooking.id, title: "محادثة خاصة مع الناقل", otherPartyId: activeBooking.carrierId, chatType: "private" }); setIsChatOpen(true); }}
                                            onGroupChat={() => { setSelectedChatInfo({ id: activeBooking.tripId, title: "جروب الرحلة الجماعي", chatType: "group" }); setIsChatOpen(true); }}
                                        />
                                    </div>
                                )}

                                {activeBooking.status === 'Pending-Carrier-Confirmation' && (
                                    <PendingConfirmationCard booking={activeBooking} />
                                )}

                                {(['Confirmed', 'Rated', 'Completed'].includes(activeBooking.status)) && (
                                    <ConfirmedTripWrapper
                                        booking={activeBooking}
                                        onRate={(t: any) => { setSelectedTripForClosure(t); setIsRatingDialogOpen(true); }}
                                        onCancel={(t: any, b: any) => { setItemToCancel({ trip: t, booking: b }); setIsCancellationDialogOpen(true); }}
                                        onPrivateChat={() => { setSelectedChatInfo({ id: activeBooking.id, title: "محادثة خاصة مع الناقل", otherPartyId: activeBooking.carrierId, chatType: "private" }); setIsChatOpen(true); }}
                                        onGroupChat={() => { setSelectedChatInfo({ id: activeBooking.tripId, title: "جروب الرحلة الجماعي", chatType: "group" }); setIsChatOpen(true); }}
                                    />
                                )}
                            </div>
                        )}

                        {!isEngaged && (
                            <Card className="border-2 border-dashed border-primary/10 bg-card/20 rounded-[3rem] py-20 text-center animate-in zoom-in-95 duration-700 shadow-2xl">
                                <CardContent className="flex flex-col items-center gap-6">
                                    <div className="p-6 bg-primary/5 rounded-full border border-primary/10 shadow-inner">
                                        <PackageOpen className="h-20 w-20 text-primary/20" />
                                    </div>
                                    <div className="space-y-2">
                                        <h3 className="text-2xl font-black text-foreground/60 uppercase tracking-tighter">الساحة التشغيلية فارغة</h3>
                                        <p className="text-sm text-muted-foreground font-bold">لا توجد حجوزات أو طلبات نشطة في سجلك حالياً.</p>
                                    </div>
                                    <Button onClick={() => router.push('/dashboard')} className="font-black h-16 px-12 rounded-3xl text-lg shadow-[0_10px_40px_rgba(190,174,119,0.3)] hover:scale-[1.05] transition-transform">
                                        بدء رحلة سيادية جديدة
                                    </Button>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </LocalErrorBoundary>

                {/* Footer Trace */}
                <div className="flex flex-col items-center justify-center gap-2 pt-10 opacity-20">
                    <div className="h-px w-24 bg-primary" />
                    <p className="text-[8px] font-black uppercase tracking-[0.5em] text-muted-foreground">Sovereign Immune System Active</p>
                </div>
            </div>

            {/* Dialogs */}
            <RateTripDialog isOpen={isRatingDialogOpen} onOpenChange={setIsRatingDialogOpen} trip={selectedTripForClosure} onConfirm={() => {}} />
            <CancellationDialog isOpen={isCancellationDialogOpen} onOpenChange={setIsCancellationDialogOpen} isCancelling={isCancelling} onConfirm={onConfirmCancelCb} trip={itemToCancel?.trip} />
            {selectedChatInfo && <ChatDialog isOpen={isChatOpen} onOpenChange={setIsChatOpen} bookingId={selectedChatInfo.id} otherPartyName={selectedChatInfo.title} otherPartyId={selectedChatInfo.otherPartyId} chatType={selectedChatInfo.chatType} />}
            {selectedBookingForPayment && <BookingPaymentDialog isOpen={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen} trip={{} as Trip} booking={selectedBookingForPayment} onConfirm={onConfirmPaymentCb} isProcessing={isConfirmingPayment} />}
            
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
