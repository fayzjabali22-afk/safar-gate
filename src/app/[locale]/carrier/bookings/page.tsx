/**
 * @page BookingRequestsPage
 * @description THE REINFORCED OPS BOX (SC-806 V2.7)
 * [SCR-988]: Fixed TransferRequest type leak.
 * [DIAMOND-STERILIZED]: Applied Protocol 16 & 88 for maximum performance and stability.
 */
'use client';

import { useState, useMemo, useCallback } from 'react';
import { useUser, useFirestore, useCollection, useFunctions, useMemoFirebase } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { BookingActionCard } from '@/components/carrier/booking-action-card';
import { Skeleton } from '@/components/ui/skeleton';
import { Inbox, ArrowRightLeft, Zap } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Booking, Trip, TransferRequest } from '@/lib/data';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getCityName } from '@/lib/constants';
import { OfferDialog } from '@/components/carrier/offer-dialog';
import { useOfferDialog } from '@/hooks/use-offer-dialog';
import { useTranslations, useLocale } from 'next-intl';
import { TransferRequestCard } from '@/components/carrier/transfer-request-card';

export default function BookingRequestsPage() {
    const { user } = useUser();
    const firestore = useFirestore();
    const functions = useFunctions();
    const { toast } = useToast();
    const t = useTranslations('bookingRequests');
    const tCommon = useTranslations('common');
    const tError = useTranslations('errorDictionary');
    const locale = useLocale();
    const [isProcessingTransfer, setIsProcessingTransfer] = useState<string | null>(null);

    const {
        selectedTrip,
        isDialogOpen,
        priceSuggestion,
        isSuggestingPrice,
        openOfferDialog,
        setIsDialogOpen,
        handleSuggestPrice,
        handleSendOffer,
    } = useOfferDialog();

    // [PROTOCOL-88]: Arterial Stability with useMemoFirebase - Fixed dependency to user.uid
    const bookingReqQuery = useMemoFirebase(() => {
        if (!user?.uid || !firestore) return null;
        return query(
            collection(firestore, 'bookings'), 
            where('carrierId', '==', user.uid), 
            where('status', '==', 'Pending-Carrier-Confirmation')
        );
    }, [user?.uid, firestore]);

    const directReqQuery = useMemoFirebase(() => {
        if (!user?.uid || !firestore) return null;
        return query(
            collection(firestore, 'trips'), 
            where('targetCarrierId', '==', user.uid), 
            where('requestType', '==', 'Direct'), 
            where('status', '==', 'Awaiting-Offers')
        );
    }, [user?.uid, firestore]);

    const transferReqQuery = useMemoFirebase(() => {
        if (!user?.uid || !firestore) return null;
        return query(
            collection(firestore, 'transferRequests'), 
            where('toCarrierId', '==', user.uid), 
            where('status', '==', 'pending')
        );
    }, [user?.uid, firestore]);

    const { data: bookings, isLoading: loadBookings } = useCollection<Booking>(bookingReqQuery);
    const { data: directTrips, isLoading: loadDirect } = useCollection<Trip>(directReqQuery);
    const { data: transfers, isLoading: loadTransfers } = useCollection<TransferRequest>(transferReqQuery);

    const isLoading = loadBookings || loadDirect || loadTransfers;

    // [DIAMOND-STERILIZATION]: Memoizing handlers to prevent child re-renders
    const handleAcceptTransfer = useCallback(async (request: TransferRequest) => {
        if (!functions) return;
        setIsProcessingTransfer(request.id);

        try {
            const acceptFn = httpsCallable(functions, 'acceptTransferSovereign');
            await acceptFn({ transferRequestId: request.id });
            toast({ title: tCommon('success') });
        } catch (error: any) {
            console.error("[Transfer Error]:", error);
            toast({
                variant: "destructive",
                title: tCommon('error'),
                description: tError(error.message || 'DEFAULT')
            });
        } finally {
            setIsProcessingTransfer(null);
        }
    }, [functions, tCommon, tError, toast]);

    const handleStaticReject = useCallback(async () => {
        // [ZERO-WASTE]: Placeholder for future logic, memoized to stay silent
    }, []);

    const hasItems = useMemo(() => 
        (bookings?.length || 0) + (directTrips?.length || 0) + (transfers?.length || 0) > 0,
    [bookings, directTrips, transfers]);

    return (
        <>
            {isLoading && (
                <div className="space-y-4">
                    <Skeleton className="h-32 w-full rounded-xl" />
                    <Skeleton className="h-32 w-full rounded-xl" />
                </div>
            )}

            {!isLoading && !hasItems && (
                <div className="flex flex-col items-center justify-center py-20 text-center opacity-60">
                    <div className="bg-muted p-4 rounded-full mb-4">
                        <Inbox className="h-10 w-10 text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-semibold">{t('inboxCleanTitle')}</h3>
                    <p className="text-sm text-muted-foreground max-w-xs">{t('inboxCleanDesc')}</p>
                </div>
            )}

            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
                {transfers && transfers.length > 0 && (
                    <section className="space-y-3">
                        <h2 className="text-sm font-bold text-red-600 flex items-center gap-2">
                            <ArrowRightLeft className="h-4 w-4" /> {t('emergencyTransfers')}
                            <Badge variant="destructive" className="h-5 px-1.5">{transfers.length}</Badge>
                        </h2>
                        {transfers.map(req => (
                            <TransferRequestCard
                                key={req.id}
                                request={req}
                                onAccept={handleAcceptTransfer}
                                onReject={handleStaticReject}
                            />
                        ))}
                    </section>
                )}
                
                {directTrips && directTrips.length > 0 && (
                    <section className="space-y-3">
                        <h2 className="text-sm font-bold text-blue-600 flex items-center gap-2">
                            <Zap className="h-4 w-4" /> {t('directRequests')}
                            <Badge className="bg-blue-100 text-blue-700 h-5 px-1.5 hover:bg-blue-200">{directTrips.length}</Badge>
                        </h2>
                        {directTrips.map(trip => (
                            <div key={trip.id} className="border border-blue-200 bg-blue-50/30 rounded-xl p-4 shadow-sm">
                                <div className="flex justify-between mb-2">
                                    <span className="font-bold text-sm">{t('specialRequestForYou')}</span>
                                    <span className="text-xs text-muted-foreground">{t('waitingOffer')}</span>
                                </div>
                                <div className="text-sm font-medium mb-4">
                                    {getCityName(trip.origin, locale)} ⬅ {getCityName(trip.destination, locale)}
                                </div>
                                <Button className="w-full bg-blue-600 text-white hover:bg-blue-700" onClick={() => openOfferDialog(trip)}>
                                    تقديم عرض سعر
                                </Button>
                            </div>
                        ))}
                    </section>
                )}

                {bookings && bookings.length > 0 && (
                    <section className="space-y-3">
                        <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <Inbox className="h-4 w-4" /> {t('pendingBookings')}
                            <Badge variant="secondary" className="h-5 px-1.5">{bookings.length}</Badge>
                        </h2>
                        <div className="grid gap-4 md:grid-cols-2">
                            {bookings.map(booking => (
                                <BookingActionCard
                                    key={booking.id}
                                    booking={booking}
                                    onReject={handleStaticReject}
                                />
                            ))}
                        </div>
                    </section>
                )}
            </div>

            {selectedTrip && (
                <OfferDialog
                    isOpen={isDialogOpen}
                    onOpenChange={setIsDialogOpen}
                    trip={selectedTrip}
                    suggestion={priceSuggestion}
                    onSuggestPrice={handleSuggestPrice}
                    isSuggestingPrice={isSuggestingPrice}
                    onSendOffer={(offerData) => handleSendOffer(offerData, '')}
                />
            )}
        </>
    );
}
