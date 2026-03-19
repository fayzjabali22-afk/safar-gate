'use client';

import { useState, useMemo } from 'react';
import { useUser, useFirestore, useCollection, useFunctions, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { BookingActionCard } from '@/components/carrier/booking-action-card';
import { Skeleton } from '@/components/ui/skeleton';
import { Inbox, ArrowRightLeft, Zap, Check, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Booking, Trip, TransferRequest, UserProfile } from '@/lib/data';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getCityName } from '@/lib/constants';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { OfferDialog } from '@/components/carrier/offer-dialog';
import { useOfferDialog } from '@/hooks/use-offer-dialog';
import { useTranslations, useLocale } from 'next-intl';
import { TransferRequestCard } from '@/components/carrier/transfer-request-card';
// function FromCarrierInfo({ carrierId }: { carrierId: string }) {
//     const firestore = useFirestore();
//     const carrierRef = useMemoFirebase(() => {
//         if (!firestore) return null;
//         return doc(firestore, 'users', carrierId);
//     }, [firestore, carrierId]);

//     const { data: carrier, isLoading } = useDoc<UserProfile>(carrierRef);
//     const t = useTranslations('bookingRequests');

//     if (isLoading) return <Skeleton className="h-8 w-32 rounded-full" />;
//     if (!carrier) return <p className="text-xs text-muted-foreground">{t('unknownCarrier')}</p>;

//     return (
//         <div className="flex items-center gap-3">
//             <Avatar className="h-8 w-8">
//                 <AvatarFallback>{carrier.firstName?.charAt(0) || 'U'}</AvatarFallback>
//             </Avatar>
//             <div>
//                 <p className="text-sm font-bold">{carrier.firstName} {carrier.lastName}</p>
//                 <p className="text-xs text-muted-foreground">{t('fellowCarrier')}</p>
//             </div>
//         </div>
//     );
// }

/**
 * @page BookingRequestsPage
 * @description THE REINFORCED OPS BOX (SC-806 V2.6)
 * Enforced useMemoFirebase for arterial stability.
 */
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
    const [currentPassengerIntentId, setCurrentPassengerIntentId] = useState('');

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

    const bookingReqQuery = useMemoFirebase(() => {
        if (!user?.uid || !firestore) return null;
        return query(collection(firestore, 'bookings'), where('carrierId', '==', user.uid), where('status', '==', 'Pending-Carrier-Confirmation'));
    }, [user, firestore]);

    const directReqQuery = useMemoFirebase(() => {
        if (!user?.uid || !firestore) return null;
        return query(collection(firestore, 'trips'), where('targetCarrierId', '==', user.uid), where('requestType', '==', 'Direct'), where('status', '==', 'Awaiting-Offers'));
    }, [user, firestore]);

    const transferReqQuery = useMemoFirebase(() => {
        if (!user?.uid || !firestore) return null;
        return query(collection(firestore, 'transferRequests'), where('toCarrierId', '==', user.uid), where('status', '==', 'pending'));
    }, [user, firestore]);

    const { data: bookings, isLoading: loadBookings } = useCollection<Booking>(bookingReqQuery);
    const { data: directTrips, isLoading: loadDirect } = useCollection<Trip>(directReqQuery);
    const { data: transfers, isLoading: loadTransfers } = useCollection<TransferRequest>(transferReqQuery);

    const isLoading = loadBookings || loadDirect || loadTransfers;

    const handleAcceptTransfer = async (request: TransferRequest) => {
        if (!functions) return;
        setIsProcessingTransfer(request.id);

        try {
            const acceptFn = httpsCallable(functions, 'acceptTransferSovereign');
            await acceptFn({ transferRequestId: request.id });
            toast({ title: tCommon('success') });
        } catch (error: any) {
            console.error(error);
            toast({
                variant: "destructive",
                title: tCommon('error'),
                description: tError(error.message || 'DEFAULT')
            });
        } finally {
            setIsProcessingTransfer(null);
        }
    };

    const hasItems = (bookings?.length || 0) + (directTrips?.length || 0) + (transfers?.length || 0) > 0;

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
                {/* {transfers && transfers.length > 0 && (
                    <section className="space-y-3">
                        <h2 className="text-sm font-bold text-red-600 flex items-center gap-2">
                            <ArrowRightLeft className="h-4 w-4" /> {t('emergencyTransfers')}
                            <Badge variant="destructive" className="h-5 px-1.5">{transfers.length}</Badge>
                        </h2>
                        {transfers.map(req => (
                            <div key={req.id} className="border-2 border-red-100 bg-red-50/50 rounded-xl p-4 space-y-3 shadow-sm">
                                <FromCarrierInfo carrierId={req.fromCarrierId} />
                                <div className="text-xs text-muted-foreground bg-background/60 p-2 rounded">
                                    <p><strong>{t('tripLabel')}:</strong> {getCityName(req.tripDetails.origin, locale)} ➝ {getCityName(req.tripDetails.destination, locale)}</p>
                                    <p><strong>{t('passengersLabel')}:</strong> {rِِeq.tripDetails.passengerCount}</p>
                                    <p><strong>{t('dateLabel')}:</strong> {new Date(req.tripDetails.departureDate).toLocaleDateString()}</p>
                                </div>
                                <Button
                                    variant="destructive"
                                    className="w-full"
                                    onClick={() => handleAcceptTransfer(req)}
                                    disabled={!!isProcessingTransfer}
                                >
                                    {isProcessingTransfer === req.id ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Check className="ml-2 h-4 w-4" />}
                                    {t('acceptAndReceive')}
                                </Button>
                            </div>
                        ))}
                    </section>
                )} */}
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
                                onReject={async () => { }}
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
                                    onReject={async () => { }}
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
                    onSendOffer={(offerData) => handleSendOffer(offerData, currentPassengerIntentId)} // ✅ 
                />
            )}

        </>
    );
}
