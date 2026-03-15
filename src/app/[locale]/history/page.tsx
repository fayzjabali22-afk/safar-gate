// // 'use client';

// // import { useMemo, useState } from 'react';
// // import { useRouter, usePathname } from '@/i18n/routing';
// // import { useSearchParams } from 'next/navigation';
// // import { AppLayout } from '@/components/app-layout';
// // import { Button } from '@/components/ui/button';
// // import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
// // import { useUser, useFirestore, useCollection, useFunctions, useDoc, useMemoFirebase } from '@/firebase';
// // import { Skeleton } from '@/components/ui/skeleton';
// // import type { Trip, Offer, Booking, UserProfile } from '@/lib/data';
// // import { PackageOpen, LayoutGrid, ArrowRight } from 'lucide-react';
// // import { useToast } from '@/hooks/use-toast';
// // import { doc, serverTimestamp, collection, query, where, runTransaction, increment, deleteDoc, limit } from 'firebase/firestore';
// // import { httpsCallable } from 'firebase/functions';
// // import { OfferDecisionRoom } from '@/components/offer-decision-room';
// // import { RateTripDialog } from '@/components/trip-closure/rate-trip-dialog';
// // import { CancellationDialog } from '@/components/booking/cancellation-dialog';
// // import { ChatDialog } from '@/components/chat/chat-dialog';
// // import { BookingPaymentDialog } from '@/components/booking/booking-payment-dialog';
// // import { PendingPaymentCard, PendingConfirmationCard, AwaitingOffersCard } from '@/components/history/status-cards';
// // import { HeroTicket } from '@/components/history/hero-ticket';
// // import { useUserProfile } from '@/hooks/use-user-profile';
// // import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';

// // /**
// //  * @component AwaitingOffersWrapper
// //  * @description THE ARTERIAL MATCHER [SC-806 V2.6]
// //  */
// // function AwaitingOffersWrapper({
// //     trip,
// //     onClick,
// //     onWithdraw
// // }: {
// //     trip: Trip,
// //     onClick: () => void,
// //     onWithdraw: () => void
// // }) {
// //     const firestore = useFirestore();

// //     const offersQuery = useMemoFirebase(() => {
// //         if (!firestore) return null;
// //         return query(collection(firestore, 'trips', trip.id, 'offers'));
// //     }, [firestore, trip.id]);
// //     const { data: offers } = useCollection(offersQuery);

// //     const radarQuery = useMemoFirebase(() => {
// //         if (!firestore) return null;
// //         const tripDateDay = trip.departureDate.split('T')[0];
// //         const nextDay = new Date(new Date(tripDateDay).getTime() + 86400000).toISOString().split('T')[0];

// //         return query(
// //             collection(firestore, 'trips'),
// //             where('status', '==', 'Planned'),
// //             where('origin', '==', trip.origin),
// //             where('destination', '==', trip.destination),
// //             where('departureDate', '>=', tripDateDay),
// //             where('departureDate', '<', nextDay),
// //             where('availableSeats', '>=', trip.passengers || 1),
// //             limit(10)
// //         );
// //     }, [firestore, trip.origin, trip.destination, trip.departureDate, trip.passengers]);

// //     const { data: matches } = useCollection(radarQuery);

// //     return (
// //         <AwaitingOffersCard
// //             trip={trip}
// //             offerCount={offers?.length || 0}
// //             matchingTripCount={matches?.length || 0}
// //             onClick={onClick}
// //             onWithdraw={onWithdraw}
// //         />
// //     );
// // }

// // /**
// //  * @component ConfirmedTripWrapper
// //  * @description THE ARTERIAL IDENTITY DISPATCHER [SC-806 V2.6]
// //  */
// // const ConfirmedTripWrapper = ({ booking, onRate, onCancel, onChat }: any) => {
// //     const firestore = useFirestore();
// //     const tripRef = useMemoFirebase(() => firestore ? doc(firestore, 'trips', booking.tripId) : null, [firestore, booking.tripId]);
// //     const { data: trip } = useDoc<Trip>(tripRef);

// //     const carrierRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', booking.carrierId) : null, [firestore, booking.carrierId]);
// //     const { data: carrierProfile } = useDoc<UserProfile>(carrierRef);

// //     if (!trip) return <Skeleton className="h-48 w-full rounded-lg mb-4" />;

// //     return (
// //         <HeroTicket
// //             trip={trip}
// //             booking={booking}
// //             carrierProfile={carrierProfile}
// //             onRateTrip={onRate}
// //             onCancelBooking={onCancel}
// //             onMessageCarrier={onChat}
// //         />
// //     );
// // };

// // /**
// //  * @page HistoryPage
// //  * @description THE REINFORCED OPS ROOM (SC-806 V2.6)
// //  * Enforced useMemoFirebase for queries to ensure zero redundant reads.
// //  */
// // export default function HistoryPage() {
// //     const { toast } = useToast();
// //     const { user, isUserLoading } = useUser();
// //     const { profile, isEngaged, engagementType, activeEngagement, isLoading: isProfileLoading } = useUserProfile();
// //     const firestore = useFirestore();
// //     const functions = useFunctions();
// //     const router = useRouter();
// //     const pathname = usePathname();
// //     const searchParams = useSearchParams();

// //     const showDecisionRoom = searchParams.get('view') === 'decision';

// //     const setView = (view: 'list' | 'decision') => {
// //         const params = new URLSearchParams(searchParams.toString());
// //         if (view === 'decision') params.set('view', 'decision');
// //         else params.delete('view');
// //         router.replace(`${pathname}?${params.toString()}`);
// //     };

// //     const [isProcessing, setIsProcessing] = useState(false);
// //     const [isRatingDialogOpen, setIsRatingDialogOpen] = useState(false);
// //     const [selectedTripForClosure, setSelectedTripForClosure] = useState<Trip | null>(null);
// //     const [isCancellationDialogOpen, setIsCancellationDialogOpen] = useState(false);
// //     const [isCancelling, setIsCancelling] = useState(false);
// //     const [itemToCancel, setItemToCancel] = useState<{ trip: Trip, booking: Booking } | null>(null);
// //     const [isChatOpen, setIsChatOpen] = useState(false);
// //     const [selectedChatInfo, setSelectedChatInfo] = useState<{ id: string; title: string; otherPartyId?: string } | null>(null);
// //     const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
// //     const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
// //     const [selectedBookingForPayment, setSelectedBookingForPayment] = useState<Booking | null>(null);

// //     const activeBooking = engagementType === 'BOOKING' ? activeEngagement?.data as Booking : null;
// //     const activeIntent = engagementType === 'INTENT' ? activeEngagement?.data as Trip : null;

// //     const offersQuery = useMemoFirebase(() => {
// //         if (!firestore || !activeIntent) return null;
// //         return query(collection(firestore, 'trips', activeIntent.id, 'offers'));
// //     }, [firestore, activeIntent?.id]);
// //     const { data: offers } = useCollection<Offer>(offersQuery);

// //     const handleAcceptOffer = async (trip: Trip, offer: Offer) => {
// //         if (!firestore || !user) return;
// //         setIsProcessing(true);
// //         try {
// //             await runTransaction(firestore, async (transaction) => {
// //                 const tripRef = doc(firestore, 'trips', trip.id);
// //                 const offerRef = doc(firestore, 'trips', trip.id, 'offers', offer.id);
// //                 const bookingRef = doc(collection(firestore, 'bookings'));
// //                 transaction.update(tripRef, { status: 'Pending-Carrier-Confirmation', carrierId: offer.carrierId, price: offer.price, currency: offer.currency, acceptedOfferId: offer.id, updatedAt: serverTimestamp() });
// //                 transaction.update(offerRef, { status: 'Accepted' });
// //                 transaction.set(bookingRef, { id: bookingRef.id, tripId: trip.id, userId: user.uid, carrierId: offer.carrierId, seats: trip.passengers || 1, status: 'Pending-Carrier-Confirmation', totalPrice: offer.price, currency: offer.currency, passengersDetails: trip.passengersDetails || [], createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
// //             });
// //             toast({ title: "تم قبول العرض بنجاح! 🎉" });
// //             setView('list');
// //         } catch (e: any) {
// //             toast({ variant: "destructive", title: "فشل قبول العرض" });
// //         } finally {
// //             setIsProcessing(false);
// //         }
// //     };

// //     const handleConfirmPayment = async () => {
// //         if (!firestore || !selectedBookingForPayment) return;
// //         setIsConfirmingPayment(true);
// //         await runTransaction(firestore, async (transaction) => {
// //             const tripRef = doc(firestore, 'trips', selectedBookingForPayment.tripId);
// //             const bookingRef = doc(firestore, 'bookings', selectedBookingForPayment.id);
// //             const tripSnap = await transaction.get(tripRef);
// //             if (!tripSnap.exists()) throw new Error("الرحلة غير موجودة.");
// //             transaction.update(tripRef, { availableSeats: increment(-selectedBookingForPayment.seats), updatedAt: serverTimestamp() });
// //             transaction.update(bookingRef, { status: 'Confirmed', updatedAt: serverTimestamp(), consentTimestamp: serverTimestamp() });
// //         }).then(() => {
// //             toast({ title: "تم تأكيد الحجز!" });
// //             setIsPaymentDialogOpen(false);
// //             setIsConfirmingPayment(false);
// //         }).catch((e) => {
// //             toast({ variant: "destructive", title: "فشل الدفع" });
// //             setIsConfirmingPayment(false);
// //         });
// //     };

// //     const handleConfirmCancellation = async () => {
// //         if (!functions || !itemToCancel) return;
// //         setIsCancelling(true);
// //         try {
// //             const cancelFn = httpsCallable(functions, 'cancelBookingSovereign');
// //             await cancelFn({ bookingId: itemToCancel.booking.id, cancelledBy: 'traveler' });
// //             toast({ title: 'تم إلغاء الحجز سيادياً' });
// //             setIsCancellationDialogOpen(false);
// //             setItemToCancel(null);
// //         } catch (e: any) {
// //             toast({ variant: 'destructive', title: 'فشل الإلغاء' });
// //         } finally {
// //             setIsCancelling(false);
// //         }
// //     };

// //     const handleWithdrawRequest = async (tripId: string) => {
// //         if (!firestore) return;
// //         if (!confirm('هل أنت متأكد من رغبتك في سحب هذا الطلب من السوق؟')) return;
// //         try {
// //             await deleteDoc(doc(firestore, 'trips', tripId));
// //             toast({ title: "تم سحب الطلب بنجاح ✅" });
// //         } catch {
// //             toast({ variant: "destructive", title: "فشل سحب الطلب" });
// //         }
// //     };

// //     const isLoading = isUserLoading || isProfileLoading;
// //     if (isLoading) return <div className="flex h-screen items-center justify-center">جاري معايرة النبض...</div>;

// //     return (
// //         <AppLayout profile={profile} user={user} isEngaged={isEngaged} engagementType={engagementType}>
// //             <div className="w-full p-4 space-y-6 pb-24">

// //                 <Card className="bg-card border-primary/50">
// //                     <CardHeader>
// //                         <div className="flex justify-between items-center">
// //                             <div>
// //                                 <CardTitle>{showDecisionRoom ? 'غرفة اتخاذ القرار' : 'غرفة عمليات الحجز'}</CardTitle>
// //                                 <CardDescription>{showDecisionRoom ? 'قارن بين العروض واختر الأنسب لك.' : 'تابع كل طلباتك وحجوزاتك النشطة.'}</CardDescription>
// //                             </div>
// //                             {!isEngaged && !showDecisionRoom && (
// //                                 <Button variant="outline" size="sm" onClick={() => router.push('/dashboard')}>
// //                                     <LayoutGrid className="ml-2 h-4 w-4" /> العودة للساحة
// //                                 </Button>
// //                             )}
// //                             {showDecisionRoom && (
// //                                 <Button variant="ghost" size="sm" onClick={() => setView('list')} className="gap-1">
// //                                     <ArrowRight className="h-4 w-4" /> رجوع للموجز
// //                                 </Button>
// //                             )}
// //                         </div>
// //                     </CardHeader>
// //                 </Card>

// //                 <LocalErrorBoundary fallbackTitle="تعثرت وحدة العمليات">
// //                     {engagementType === 'INTENT' && activeIntent && (
// //                         <>
// //                             {showDecisionRoom ? (
// //                                 <OfferDecisionRoom
// //                                     trip={activeIntent}
// //                                     offers={offers || []}
// //                                     onAcceptOffer={handleAcceptOffer}
// //                                     isProcessing={isProcessing}
// //                                     onBack={() => setView('list')}
// //                                 />
// //                             ) : (
// //                                 <AwaitingOffersWrapper
// //                                     trip={activeIntent}
// //                                     onClick={() => setView('decision')}
// //                                     onWithdraw={() => handleWithdrawRequest(activeIntent.id)}
// //                                 />
// //                             )}
// //                         </>
// //                     )}

// //                     {engagementType === 'BOOKING' && activeBooking && (
// //                         <>
// //                             {activeBooking.status === 'Pending-Payment' && (
// //                                 <PendingPaymentCard
// //                                     booking={activeBooking}
// //                                     onClick={() => { setSelectedBookingForPayment(activeBooking); setIsPaymentDialogOpen(true); }}
// //                                 />
// //                             )}
// //                             {activeBooking.status === 'Pending-Carrier-Confirmation' && (
// //                                 <PendingConfirmationCard booking={activeBooking} />
// //                             )}
// //                             {(activeBooking.status === 'Confirmed' || activeBooking.status === 'Rated' || activeBooking.status === 'Completed') && (
// //                                 <ConfirmedTripWrapper
// //                                     booking={activeBooking}
// //                                     onRate={(t: any) => { setSelectedTripForClosure(t); setIsRatingDialogOpen(true); }}
// //                                     onCancel={(t: any, b: any) => { setItemToCancel({ trip: t, booking: b }); setIsCancellationDialogOpen(true); }}
// //                                     onChat={() => {
// //                                         setSelectedChatInfo({ id: activeBooking.id, title: `دردشة الرحلة`, otherPartyId: activeBooking.carrierId });
// //                                         setIsChatOpen(true);
// //                                     }}
// //                                 />
// //                             )}
// //                         </>
// //                     )}

// //                     {!isEngaged && (
// //                         <div className="text-center py-16 text-muted-foreground border-2 border-dashed border-primary/50 rounded-lg">
// //                             <PackageOpen className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
// //                             <p className="font-bold">لا توجد حجوزات نشطة حالياً.</p>
// //                             <Button onClick={() => router.push('/dashboard')} className="mt-4">اذهب للوحة التحكم</Button>
// //                         </div>
// //                     )}
// //                 </LocalErrorBoundary>
// //             </div>

// //             <RateTripDialog isOpen={isRatingDialogOpen} onOpenChange={setIsRatingDialogOpen} trip={selectedTripForClosure} onConfirm={() => { }} />
// //             <CancellationDialog
// //                 isOpen={isCancellationDialogOpen}
// //                 onOpenChange={setIsCancellationDialogOpen}
// //                 isCancelling={isCancelling}
// //                 onConfirm={handleConfirmCancellation}
// //                 trip={itemToCancel?.trip}
// //             />
// //             {selectedChatInfo && (
// //                 <ChatDialog
// //                     isOpen={isChatOpen}
// //                     onOpenChange={setIsChatOpen}
// //                     bookingId={selectedChatInfo.id}
// //                     otherPartyName={selectedChatInfo.title}
// //                     otherPartyId={selectedChatInfo.otherPartyId}
// //                 />
// //             )}
// //             {selectedBookingForPayment && (
// //                 <BookingPaymentDialog
// //                     isOpen={isPaymentDialogOpen}
// //                     onOpenChange={setIsPaymentDialogOpen}
// //                     trip={{} as Trip}
// //                     booking={selectedBookingForPayment}
// //                     onConfirm={handleConfirmPayment}
// //                     isProcessing={isConfirmingPayment}
// //                 />
// //             )}
// //         </AppLayout>
// //     );
// // }

// 'use client';

// import { useMemo, useState } from 'react';
// import { useRouter, usePathname } from '@/i18n/routing';
// import { useSearchParams } from 'next/navigation';
// import { AppLayout } from '@/components/app-layout';
// import { Button } from '@/components/ui/button';
// import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
// import { useUser, useFirestore, useCollection, useFunctions, useDoc, useMemoFirebase } from '@/firebase';
// import { Skeleton } from '@/components/ui/skeleton';
// import type { Trip, Offer, Booking, UserProfile } from '@/lib/data';
// import { PackageOpen, LayoutGrid, ArrowRight } from 'lucide-react';
// import { useToast } from '@/hooks/use-toast';
// import { doc, serverTimestamp, collection, query, where, runTransaction, increment, deleteDoc, limit } from 'firebase/firestore';
// import { httpsCallable } from 'firebase/functions';
// import { OfferDecisionRoom } from '@/components/offer-decision-room';
// import { RateTripDialog } from '@/components/trip-closure/rate-trip-dialog';
// import { CancellationDialog } from '@/components/booking/cancellation-dialog';
// import { ChatDialog } from '@/components/chat/chat-dialog';
// import { BookingPaymentDialog } from '@/components/booking/booking-payment-dialog';
// import { PendingPaymentCard, PendingConfirmationCard, AwaitingOffersCard } from '@/components/history/status-cards';
// import { HeroTicket } from '@/components/history/hero-ticket';
// import { useUserProfile } from '@/hooks/use-user-profile';
// import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';

// /**
//  * @component AwaitingOffersWrapper
//  * @description THE ARTERIAL MATCHER [SC-806 V2.6]
//  */
// function AwaitingOffersWrapper({
//     trip,
//     onClick,
//     onWithdraw
// }: {
//     trip: Trip,
//     onClick: () => void,
//     onWithdraw: () => void
// }) {
//     const firestore = useFirestore();

//     const offersQuery = useMemoFirebase(() => {
//         if (!firestore || !trip?.id) return null;
//         return query(collection(firestore, 'trips', trip.id, 'offers'));
//     }, [firestore, trip?.id]);
//     const { data: offers } = useCollection(offersQuery);

//     const radarQuery = useMemoFirebase(() => {
//         if (!firestore || !trip?.id || !trip?.departureDate || !trip?.origin || !trip?.destination) return null;
//         const tripDateDay = trip.departureDate.split('T')[0];
//         const nextDay = new Date(new Date(tripDateDay).getTime() + 86400000).toISOString().split('T')[0];

//         return query(
//             collection(firestore, 'trips'),
//             where('status', '==', 'Planned'),
//             where('origin', '==', trip.origin),
//             where('destination', '==', trip.destination),
//             where('departureDate', '>=', tripDateDay),
//             where('departureDate', '<', nextDay),
//             where('availableSeats', '>=', trip.passengers || 1),
//             limit(10)
//         );
//     }, [firestore, trip.origin, trip.destination, trip.departureDate, trip.passengers]);

//     const { data: matches } = useCollection(radarQuery);

//     if (!trip?.id) return null;

//     return (
//         <AwaitingOffersCard
//             trip={trip}
//             offerCount={offers?.length || 0}
//             matchingTripCount={matches?.length || 0}
//             onClick={onClick}
//             onWithdraw={onWithdraw}
//         />
//     );
// }

// /**
//  * @component ConfirmedTripWrapper
//  * @description THE ARTERIAL IDENTITY DISPATCHER [SC-806 V2.6]
//  */
// const ConfirmedTripWrapper = ({ booking, onRate, onCancel, onChat }: any) => {
//     const firestore = useFirestore();
//     const tripRef = useMemoFirebase(() => firestore ? doc(firestore, 'trips', booking.tripId) : null, [firestore, booking.tripId]);
//     const { data: trip } = useDoc<Trip>(tripRef);

//     const carrierRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', booking.carrierId) : null, [firestore, booking.carrierId]);
//     const { data: carrierProfile } = useDoc<UserProfile>(carrierRef);

//     if (!trip) return <Skeleton className="h-48 w-full rounded-lg mb-4" />;

//     return (
//         <HeroTicket
//             trip={trip}
//             booking={booking}
//             carrierProfile={carrierProfile}
//             onRateTrip={onRate}
//             onCancelBooking={onCancel}
//             onMessageCarrier={onChat}
//         />
//     );
// };

// /**
//  * @page HistoryPage
//  * @description THE REINFORCED OPS ROOM (SC-806 V2.6)
//  * Enforced useMemoFirebase for queries to ensure zero redundant reads.
//  */
// export default function HistoryPage() {
//     const { toast } = useToast();
//     const { user, isUserLoading } = useUser();
//     const { profile, isEngaged, engagementType, activeEngagement, isLoading: isProfileLoading } = useUserProfile();
//     const firestore = useFirestore();
//     const functions = useFunctions();
//     const router = useRouter();
//     const pathname = usePathname();
//     const searchParams = useSearchParams();

//     const showDecisionRoom = searchParams.get('view') === 'decision';

//     const setView = (view: 'list' | 'decision') => {
//         const params = new URLSearchParams(searchParams.toString());
//         if (view === 'decision') params.set('view', 'decision');
//         else params.delete('view');
//         router.replace(`${pathname}?${params.toString()}`);
//     };

//     const [isProcessing, setIsProcessing] = useState(false);
//     const [isRatingDialogOpen, setIsRatingDialogOpen] = useState(false);
//     const [selectedTripForClosure, setSelectedTripForClosure] = useState<Trip | null>(null);
//     const [isCancellationDialogOpen, setIsCancellationDialogOpen] = useState(false);
//     const [isCancelling, setIsCancelling] = useState(false);
//     const [itemToCancel, setItemToCancel] = useState<{ trip: Trip, booking: Booking } | null>(null);
//     const [isChatOpen, setIsChatOpen] = useState(false);
//     const [selectedChatInfo, setSelectedChatInfo] = useState<{ id: string; title: string; otherPartyId?: string } | null>(null);
//     const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
//     const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
//     const [selectedBookingForPayment, setSelectedBookingForPayment] = useState<Booking | null>(null);

//     const activeBooking = engagementType === 'BOOKING' ? activeEngagement?.data as Booking : null;
//     const activeIntent = engagementType === 'INTENT' ? activeEngagement?.data as Trip : null;

//     const offersQuery = useMemoFirebase(() => {
//         if (!firestore || !activeIntent) return null;
//         return query(collection(firestore, 'trips', activeIntent.id, 'offers'));
//     }, [firestore, activeIntent?.id]);
//     const { data: offers } = useCollection<Offer>(offersQuery);

//     const handleAcceptOffer = async (trip: Trip, offer: Offer) => {
//         if (!firestore || !user) return;
//         setIsProcessing(true);
//         try {
//             await runTransaction(firestore, async (transaction) => {
//                 const tripRef = doc(firestore, 'trips', trip.id);
//                 const offerRef = doc(firestore, 'trips', trip.id, 'offers', offer.id);
//                 const bookingRef = doc(collection(firestore, 'bookings'));
//                 transaction.update(tripRef, { status: 'Pending-Carrier-Confirmation', carrierId: offer.carrierId, price: offer.price, currency: offer.currency, acceptedOfferId: offer.id, updatedAt: serverTimestamp() });
//                 transaction.update(offerRef, { status: 'Accepted' });
//                 transaction.set(bookingRef, { id: bookingRef.id, tripId: trip.id, userId: user.uid, carrierId: offer.carrierId, seats: trip.passengers || 1, status: 'Pending-Carrier-Confirmation', totalPrice: offer.price, currency: offer.currency, passengersDetails: trip.passengersDetails || [], createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
//             });
//             toast({ title: "تم قبول العرض بنجاح! 🎉" });
//             setView('list');
//         } catch (e: any) {
//             toast({ variant: "destructive", title: "فشل قبول العرض" });
//         } finally {
//             setIsProcessing(false);
//         }
//     };

//     const handleConfirmPayment = async () => {
//         if (!firestore || !selectedBookingForPayment) return;
//         setIsConfirmingPayment(true);
//         await runTransaction(firestore, async (transaction) => {
//             const tripRef = doc(firestore, 'trips', selectedBookingForPayment.tripId);
//             const bookingRef = doc(firestore, 'bookings', selectedBookingForPayment.id);
//             const tripSnap = await transaction.get(tripRef);
//             if (!tripSnap.exists()) throw new Error("الرحلة غير موجودة.");
//             transaction.update(tripRef, { availableSeats: increment(-selectedBookingForPayment.seats), updatedAt: serverTimestamp() });
//             transaction.update(bookingRef, { status: 'Confirmed', updatedAt: serverTimestamp(), consentTimestamp: serverTimestamp() });
//         }).then(() => {
//             toast({ title: "تم تأكيد الحجز!" });
//             setIsPaymentDialogOpen(false);
//             setIsConfirmingPayment(false);
//         }).catch((e) => {
//             toast({ variant: "destructive", title: "فشل الدفع" });
//             setIsConfirmingPayment(false);
//         });
//     };

//     const handleConfirmCancellation = async () => {
//         if (!functions || !itemToCancel) return;
//         setIsCancelling(true);
//         try {
//             const cancelFn = httpsCallable(functions, 'cancelBookingSovereign');
//             await cancelFn({ bookingId: itemToCancel.booking.id, cancelledBy: 'traveler' });
//             toast({ title: 'تم إلغاء الحجز سيادياً' });
//             setIsCancellationDialogOpen(false);
//             setItemToCancel(null);
//         } catch (e: any) {
//             toast({ variant: 'destructive', title: 'فشل الإلغاء' });
//         } finally {
//             setIsCancelling(false);
//         }
//     };

//     const handleWithdrawRequest = async (tripId: string) => {
//         if (!firestore) return;
//         if (!confirm('هل أنت متأكد من رغبتك في سحب هذا الطلب من السوق؟')) return;
//         try {
//             await deleteDoc(doc(firestore, 'trips', tripId));
//             toast({ title: "تم سحب الطلب بنجاح ✅" });
//         } catch {
//             toast({ variant: "destructive", title: "فشل سحب الطلب" });
//         }
//     };

//     const isLoading = isUserLoading || isProfileLoading;
//     if (isLoading) return <div className="flex h-screen items-center justify-center">جاري معايرة النبض...</div>;

//     return (
//         <AppLayout profile={profile} user={user} isEngaged={isEngaged} engagementType={engagementType}>
//             <div className="w-full p-4 space-y-6 pb-24">

//                 <Card className="bg-card border-primary/50">
//                     <CardHeader>
//                         <div className="flex justify-between items-center">
//                             <div>
//                                 <CardTitle>{showDecisionRoom ? 'غرفة اتخاذ القرار' : 'غرفة عمليات الحجز'}</CardTitle>
//                                 <CardDescription>{showDecisionRoom ? 'قارن بين العروض واختر الأنسب لك.' : 'تابع كل طلباتك وحجوزاتك النشطة.'}</CardDescription>
//                             </div>
//                             {!isEngaged && !showDecisionRoom && (
//                                 <Button variant="outline" size="sm" onClick={() => router.push('/dashboard')}>
//                                     <LayoutGrid className="ml-2 h-4 w-4" /> العودة للساحة
//                                 </Button>
//                             )}
//                             {showDecisionRoom && (
//                                 <Button variant="ghost" size="sm" onClick={() => setView('list')} className="gap-1">
//                                     <ArrowRight className="h-4 w-4" /> رجوع للموجز
//                                 </Button>
//                             )}
//                         </div>
//                     </CardHeader>
//                 </Card>

//                 <LocalErrorBoundary fallbackTitle="تعثرت وحدة العمليات">
//                     {engagementType === 'INTENT' && activeIntent && (
//                         <>
//                             {showDecisionRoom ? (
//                                 <OfferDecisionRoom
//                                     trip={activeIntent}
//                                     offers={offers || []}
//                                     onAcceptOffer={handleAcceptOffer}
//                                     isProcessing={isProcessing}
//                                     onBack={() => setView('list')}
//                                 />
//                             ) : (
//                                 <AwaitingOffersWrapper
//                                     trip={activeIntent}
//                                     onClick={() => setView('decision')}
//                                     onWithdraw={() => handleWithdrawRequest(activeIntent.id)}
//                                 />
//                             )}
//                         </>
//                     )}

//                     {engagementType === 'BOOKING' && activeBooking && (
//                         <>
//                             {activeBooking.status === 'Pending-Payment' && (
//                                 <PendingPaymentCard
//                                     booking={activeBooking}
//                                     onClick={() => { setSelectedBookingForPayment(activeBooking); setIsPaymentDialogOpen(true); }}
//                                 />
//                             )}
//                             {activeBooking.status === 'Pending-Carrier-Confirmation' && (
//                                 <PendingConfirmationCard booking={activeBooking} />
//                             )}
//                             {(activeBooking.status === 'Confirmed' || activeBooking.status === 'Rated' || activeBooking.status === 'Completed') && (
//                                 <ConfirmedTripWrapper
//                                     booking={activeBooking}
//                                     onRate={(t: any) => { setSelectedTripForClosure(t); setIsRatingDialogOpen(true); }}
//                                     onCancel={(t: any, b: any) => { setItemToCancel({ trip: t, booking: b }); setIsCancellationDialogOpen(true); }}
//                                     onChat={() => {
//                                         setSelectedChatInfo({ id: activeBooking.id, title: `دردشة الرحلة`, otherPartyId: activeBooking.carrierId });
//                                         setIsChatOpen(true);
//                                     }}
//                                 />
//                             )}
//                         </>
//                     )}

//                     {!isEngaged && (
//                         <div className="text-center py-16 text-muted-foreground border-2 border-dashed border-primary/50 rounded-lg">
//                             <PackageOpen className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
//                             <p className="font-bold">لا توجد حجوزات نشطة حالياً.</p>
//                             <Button onClick={() => router.push('/dashboard')} className="mt-4">اذهب للوحة التحكم</Button>
//                         </div>
//                     )}
//                 </LocalErrorBoundary>
//             </div>

//             <RateTripDialog isOpen={isRatingDialogOpen} onOpenChange={setIsRatingDialogOpen} trip={selectedTripForClosure} onConfirm={() => { }} />
//             <CancellationDialog
//                 isOpen={isCancellationDialogOpen}
//                 onOpenChange={setIsCancellationDialogOpen}
//                 isCancelling={isCancelling}
//                 onConfirm={handleConfirmCancellation}
//                 trip={itemToCancel?.trip}
//             />
//             {selectedChatInfo && (
//                 <ChatDialog
//                     isOpen={isChatOpen}
//                     onOpenChange={setIsChatOpen}
//                     bookingId={selectedChatInfo.id}
//                     otherPartyName={selectedChatInfo.title}
//                     otherPartyId={selectedChatInfo.otherPartyId}
//                 />
//             )}
//             {selectedBookingForPayment && (
//                 <BookingPaymentDialog
//                     isOpen={isPaymentDialogOpen}
//                     onOpenChange={setIsPaymentDialogOpen}
//                     trip={{} as Trip}
//                     booking={selectedBookingForPayment}
//                     onConfirm={handleConfirmPayment}
//                     isProcessing={isConfirmingPayment}
//                 />
//             )}
//         </AppLayout>
//     );
// }
'use client';

import { useMemo, useState } from 'react';
import { useRouter, usePathname } from '@/i18n/routing';
import { useSearchParams } from 'next/navigation';
import { AppLayout } from '@/components/app-layout';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import type { Trip, Offer, Booking, UserProfile } from '@/lib/data';
import { PackageOpen, LayoutGrid, ArrowRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
// import { doc, serverTimestamp, collection, query, where, runTransaction, increment, deleteDoc, limit, updateDoc, setDoc } from 'firebase/firestore';
import { doc, serverTimestamp, collection, query, where, runTransaction, increment, deleteDoc, limit, updateDoc, setDoc } from 'firebase/firestore';
import { OfferDecisionRoom } from '@/components/offer-decision-room';
import { RateTripDialog } from '@/components/trip-closure/rate-trip-dialog';
import { CancellationDialog } from '@/components/booking/cancellation-dialog';
import { ChatDialog } from '@/components/chat/chat-dialog';
import { BookingPaymentDialog } from '@/components/booking/booking-payment-dialog';
import { PendingPaymentCard, PendingConfirmationCard, AwaitingOffersCard } from '@/components/history/status-cards';
import { HeroTicket } from '@/components/history/hero-ticket';
import { useUserProfile } from '@/hooks/use-user-profile';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { onMessage } from 'firebase/messaging';

/**
 * @component AwaitingOffersWrapper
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

    // FIX: guard on trip?.id — activeIntent arrives async and can be undefined on first render
    const offersQuery = useMemoFirebase(() => {
        if (!firestore || !trip?.id) return null;
        return query(collection(firestore, 'trips', trip.id, 'offers'));
    }, [firestore, trip?.id]);
    const { data: offers } = useCollection<Offer>(offersQuery);

    const radarQuery = useMemoFirebase(() => {
        if (!firestore || !trip?.id || !trip?.departureDate || !trip?.origin || !trip?.destination) return null;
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
    }, [firestore, trip?.id, trip?.origin, trip?.destination, trip?.departureDate, trip?.passengers]);

    const { data: matches } = useCollection(radarQuery);

    // FIX: don't render until trip is hydrated
    if (!trip?.id) return <Skeleton className="h-32 w-full rounded-lg" />;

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
 */
export default function HistoryPage() {
    const { toast } = useToast();
    const { user, isUserLoading } = useUser();
    const { profile, isEngaged, engagementType, activeEngagement, isLoading: isProfileLoading } = useUserProfile();
    const firestore = useFirestore();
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

    // FIX: guard on activeIntent?.id (not just activeIntent) — prevents passing undefined to collection()
    const offersQuery = useMemoFirebase(() => {
        if (!firestore || !activeIntent?.id) return null;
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
            // Clear activeIntentId now that the intent has been converted to a booking
            if (user) {
                const userRef = doc(firestore, 'users', user.uid);
                await updateDoc(userRef, { activeIntentId: null, activeBookingId: null });
            }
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
            const bookingRef = doc(firestore, 'bookings', selectedBookingForPayment.id);

            // ✅ بس غيّر status الحجز — المقاعد اتخصمت بالفعل في confirm-booking
            transaction.update(bookingRef, {
                status: 'Confirmed',
                updatedAt: serverTimestamp(),
                consentTimestamp: serverTimestamp()
            });
        }).then(() => {
            toast({ title: "تم تأكيد الحجز!" });
            setIsPaymentDialogOpen(false);
            setIsConfirmingPayment(false);
        }).catch((e) => {
            toast({ variant: "destructive", title: "فشل الدفع" });
            setIsConfirmingPayment(false);
        });
    };
    // const handleConfirmPayment = async () => {
    //     if (!firestore || !selectedBookingForPayment) return;
    //     setIsConfirmingPayment(true);
    //     await runTransaction(firestore, async (transaction) => {
    //         const tripRef = doc(firestore, 'trips', selectedBookingForPayment.tripId);
    //         const bookingRef = doc(firestore, 'bookings', selectedBookingForPayment.id);
    //         const tripSnap = await transaction.get(tripRef);
    //         if (!tripSnap.exists()) throw new Error("الرحلة غير موجودة.");
    //         transaction.update(tripRef, { availableSeats: increment(-selectedBookingForPayment.seats), updatedAt: serverTimestamp() });
    //         transaction.update(bookingRef, { status: 'Confirmed', updatedAt: serverTimestamp(), consentTimestamp: serverTimestamp() });
    //     }).then(() => {
    //         toast({ title: "تم تأكيد الحجز!" });
    //         setIsPaymentDialogOpen(false);
    //         setIsConfirmingPayment(false);
    //     }).catch((e) => {
    //         toast({ variant: "destructive", title: "فشل الدفع" });
    //         setIsConfirmingPayment(false);
    //     });
    // };

    // const handleConfirmCancellation = async () => {
    //     if (!firestore || !itemToCancel) return;
    //     setIsCancelling(true);
    //     try {
    //         const bookingRef = doc(firestore, 'bookings', itemToCancel.booking.id);
    //         await updateDoc(bookingRef, {
    //             status: 'Cancelled',
    //             cancelledBy: 'traveler',
    //             cancelledAt: serverTimestamp(),
    //         });
    //         toast({ title: 'تم إلغاء الحجز بنجاح' });
    //         setIsCancellationDialogOpen(false);
    //         setItemToCancel(null);
    //     } catch (e: any) {
    //         toast({ variant: 'destructive', title: 'فشل الإلغاء، حاول مرة أخرى' });
    //     } finally {
    //         setIsCancelling(false);
    //     }
    // };
    const handleConfirmCancellation = async () => {
        if (!firestore || !itemToCancel || !user) return;
        setIsCancelling(true);
        try {
            const bookingRef = doc(firestore, 'bookings', itemToCancel.booking.id);
            const userRef = doc(firestore, 'users', user.uid);
            const tripRef = doc(firestore, 'trips', itemToCancel.trip.id);
            const notificationRef = doc(collection(firestore, 'notifications'));

            await Promise.all([
                // 1. تحديث الحجز
                updateDoc(bookingRef, {
                    status: 'Cancelled',
                    cancelledBy: 'traveler',
                    cancelledAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                }),
                // 2. امسح activeBookingId من المسافر
                updateDoc(userRef, {
                    activeBookingId: null,
                    updatedAt: serverTimestamp(),
                }),
                // 3. رجّع المقاعد للرحلة
                updateDoc(tripRef, {
                    availableSeats: increment(itemToCancel.booking.seats || 1),
                    updatedAt: serverTimestamp(),
                }),
                // 4. ✅ إشعار للناقل
                setDoc(notificationRef, {
                    userId: itemToCancel.booking.carrierId,
                    title: 'إلغاء حجز من مسافر ❌',
                    message: `قام مسافر بإلغاء حجزه على رحلة ${itemToCancel.trip.origin} ← ${itemToCancel.trip.destination}`,
                    type: 'booking_cancelled_by_traveler',
                    isRead: false,
                    bookingId: itemToCancel.booking.id,
                    tripId: itemToCancel.trip.id,
                    createdAt: serverTimestamp(),
                }),
            ]);

            toast({ title: 'تم إلغاء الحجز بنجاح' });
            setIsCancellationDialogOpen(false);
            setItemToCancel(null);
        } catch (e: any) {
            console.error('Cancel error:', e);
            toast({ variant: 'destructive', title: 'فشل الإلغاء، حاول مرة أخرى' });
        } finally {
            setIsCancelling(false);
        }
    };
    const handleWithdrawRequest = async (tripId: string) => {
        if (!firestore || !user) return;
        if (!confirm('هل أنت متأكد من رغبتك في سحب هذا الطلب من السوق؟')) return;
        try {
            await deleteDoc(doc(firestore, 'trips', tripId));
            // Clear activeIntentId so the engagement resets
            const userRef = doc(firestore, 'users', user.uid);
            await updateDoc(userRef, { activeIntentId: null });
            toast({ title: "تم سحب الطلب بنجاح ✅" });
        } catch {
            toast({ variant: "destructive", title: "فشل سحب الطلب" });
        }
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
                                // <ConfirmedTripWrapper
                                //     booking={activeBooking}
                                //     onRate={(t: any) => { setSelectedTripForClosure(t); setIsRatingDialogOpen(true); }}
                                //     onCancel={(t: any, b: any) => { setItemToCancel({ trip: t, booking: b }); setIsCancellationDialogOpen(true); }}
                                //     onChat={() => {
                                //         setSelectedChatInfo({ id: activeBooking.id, title: `دردشة الرحلة`, otherPartyId: activeBooking.carrierId });
                                //         setIsChatOpen(true);
                                //     }}
                                // />
                                <ConfirmedTripWrapper
                                    booking={activeBooking}
                                    onRate={(t: any) => { setSelectedTripForClosure(t); setIsRatingDialogOpen(true); }}
                                    onCancel={(t: any, b: any) => { setItemToCancel({ trip: t, booking: b }); setIsCancellationDialogOpen(true); }}

                                    onPrivateChat={() => {
                                        setSelectedChatInfo({
                                            id: activeBooking.id,
                                            title: "الدردشة مع الناقل",
                                            otherPartyId: activeBooking.carrierId,
                                            chatType: "private"
                                        });
                                        setIsChatOpen(true);
                                    }}

                                    onGroupChat={() => {
                                        setSelectedChatInfo({
                                            id: activeBooking.tripId,
                                            title: "جروب الرحلة",
                                            chatType: "group"
                                        });
                                        setIsChatOpen(true);
                                    }}
                                />
                            )}
                        </>
                    )}

                    {!isEngaged && (
                        <div className="text-center py-16 text-muted-foreground border-2 border-dashed border-primary/50 rounded-lg">
                            <PackageOpen className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
                            <p className="font-bold">لا توجد حجوزات نشطة حالياً.</p>
                            <Button onClick={() => router.push('/dashboard')} className="mt-4">اذهب للوحة التحكم</Button>
                        </div>
                    )}
                </LocalErrorBoundary>
            </div>

            <RateTripDialog isOpen={isRatingDialogOpen} onOpenChange={setIsRatingDialogOpen} trip={selectedTripForClosure} onConfirm={() => { }} />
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
                    chatType={selectedChatInfo.chatType}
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