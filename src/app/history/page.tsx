'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where, orderBy, doc, writeBatch, serverTimestamp, increment } from 'firebase/firestore';
import { ScheduledTripCard } from '@/components/scheduled-trip-card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { History, Calendar, CheckCircle2, Ticket, Wallet, Star, Loader2, CheckCircle } from 'lucide-react';
import type { Booking, Trip } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';
import { CancellationDialog } from '@/components/booking/cancellation-dialog';
import { BookingPaymentDialog } from '@/components/booking/booking-payment-dialog';
import { ChatDialog } from '@/components/chat/chat-dialog';
import { QRDialog } from '@/components/history/qr-dialog';
import { RateTripDialog } from '@/components/booking/rate-trip-dialog';
import { useTripActions } from '@/hooks/use-trip-actions';
import { Button } from '@/components/ui/button';

/**
 * @file src/app/history/page.tsx
 * @description SOVEREIGN HISTORY OPS [STERILIZED CMD-401]
 * Unified Trip History with i18n support and Traveler Arrival Confirmation.
 */
export default function HistoryPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const t = useTranslations('history');
  const { confirmArrival, isProcessing } = useTripActions();

  const [bookingToCancel, setBookingToCancel] = useState<{trip: Trip, booking: Booking} | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [paymentBooking, setPaymentBooking] = useState<{trip: Trip, booking: Booking} | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [activeChat, setActiveChat] = useState<{booking: Booking, trip: Trip} | null>(null);
  const [qrData, setQrData] = useState<any | null>(null);
  const [ratingTarget, setRatingTarget] = useState<{trip: Trip, booking: Booking} | null>(null);

  const bookingsQuery = useMemo(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'bookings'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
  }, [firestore, user]);

  const { data: bookings, isLoading: isLoadingBookings } = useCollection<Booking>(bookingsQuery);

  const tripIds = useMemo(() => (bookings ? Array.from(new Set(bookings.map((b) => b.tripId))) : []), [bookings]);

  const tripsQuery = useMemo(() => {
    if (!firestore || tripIds.length === 0) return null;
    return query(collection(firestore, 'trips'), where('__name__', 'in', tripIds));
  }, [firestore, tripIds]);

  const { data: trips, isLoading: isLoadingTrips } = useCollection<Trip>(tripsQuery);

  const tripsMap = useMemo(() => {
    const map = new Map<string, Trip>();
    trips?.forEach((t) => map.set(t.id, t));
    return map;
  }, [trips]);

  const handleConfirmCancellation = async () => {
    if (!firestore || !bookingToCancel) return;
    setIsCancelling(true);
    const { trip, booking } = bookingToCancel;

    try {
      const batch = writeBatch(firestore);
      batch.update(doc(firestore, 'bookings', booking.id), {
        status: 'Cancelled',
        cancelledBy: 'traveler',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(firestore, 'trips', trip.id), {
        availableSeats: increment(booking.seats),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      
      toast({ 
          title: t('toasts.cancelledTitle'),
          description: t('toasts.cancelledDesc') 
      });
    } catch (error) {
      toast({ variant: 'destructive', title: t('errors.cancelFailed') });
    } finally {
      setIsCancelling(false);
      setBookingToCancel(null);
    }
  };

  const handleConfirmPayment = async () => {
    if (!firestore || !paymentBooking) return;
    setIsProcessingPayment(true);
    const { booking } = paymentBooking;

    try {
      const batch = writeBatch(firestore);
      batch.update(doc(firestore, 'bookings', booking.id), {
        status: 'Confirmed',
        consentTimestamp: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      
      toast({ 
          title: t('toasts.paymentConfirmedTitle'), 
          description: t('toasts.paymentConfirmedDesc') 
      });
    } catch (error) {
      toast({ variant: 'destructive', title: t('errors.paymentFailed') });
    } finally {
      setIsProcessingPayment(false);
      setPaymentBooking(null);
    }
  };

  const renderBookingCard = (booking: Booking) => {
    const trip = tripsMap.get(booking.tripId);
    if (!trip) return null;

    const isPendingPayment = booking.status === 'Pending-Payment';
    const isConfirmed = booking.status === 'Confirmed';
    const isCompleted = booking.status === 'Completed' || trip.status === 'Completed';
    const isRated = booking.status === 'Rated';
    const isArrivalLoading = isProcessing === `arrival-${booking.id}`;

    return (
      <div key={booking.id} className="relative group">
        <ScheduledTripCard
          trip={trip}
          booking={booking}
          context="history"
          onCancelBooking={(t, b) => setBookingToCancel({ trip: t, booking: b })}
          onMessageCarrier={(b, t) => setActiveChat({ booking: b, trip: t })}
        />
        
        <div className="mt-3 grid grid-cols-2 gap-2 px-1">
            {/* Arrival Guard: Only for In-Transit trips & Confirmed bookings */}
            {trip.status === 'In-Transit' && booking.status === 'Confirmed' && (
                <Button 
                    onClick={() => confirmArrival(booking.id, trip.id, booking.seats)}
                    disabled={isArrivalLoading}
                    className="col-span-2 bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-600 hover:to-amber-700 text-white shadow-lg border-0 h-12 text-sm font-black"
                >
                    {isArrivalLoading ? (
                        <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    ) : (
                        <CheckCircle className="w-5 h-5 mr-2" />
                    )}
                    تأكيد الوصول (حمد لله على السلامة)
                </Button>
            )}

            {isPendingPayment && (
                <button onClick={() => setPaymentBooking({ trip, booking })} className="col-span-2 flex items-center justify-center gap-2 bg-accent text-accent-foreground py-2.5 rounded-lg text-sm font-bold shadow-lg active:scale-95 transition-transform">
                    <Wallet className="h-4 w-4" /> {t('actions.payDeposit')}
                </button>
            )}
            
            {isConfirmed && !isCompleted && (
                <button onClick={() => setQrData({
                    tripId: trip.id, bookingId: booking.id, passengerName: booking.passengersDetails?.[0]?.name || 'Passenger',
                    seats: booking.seats, pickup: trip.meetingPoint || 'To be coordinated',
                    origin: trip.origin, destination: trip.destination, departureDate: trip.departureDate,
                    carrierName: trip.carrierName || 'Captain', vehicleType: trip.vehicleType || 'Tourist Vehicle'
                })} className="col-span-2 flex items-center justify-center gap-2 bg-primary text-secondary py-2.5 rounded-lg text-sm font-black shadow-lg active:scale-95 transition-transform">
                    <Ticket className="h-4 w-4" /> {t('actions.viewTicket')}
                </button>
            )}

            {isCompleted && !isRated && (
                <button onClick={() => setRatingTarget({ trip, booking })} className="col-span-2 flex items-center justify-center gap-2 bg-yellow-500 text-black py-2.5 rounded-lg text-sm font-black shadow-lg active:scale-95 transition-transform animate-pulse">
                    <Star className="h-4 w-4 fill-black" /> {t('actions.rateCarrier')}
                </button>
            )}

            {isRated && (
                <div className="col-span-2 flex items-center justify-center gap-2 bg-green-500/10 text-green-600 py-2 rounded-lg text-[10px] font-bold border border-green-500/20">
                    <CheckCircle2 className="h-3 w-3" /> {t('actions.rated')}
                </div>
            )}
        </div>
      </div>
    );
  };

  if (isLoadingBookings || isLoadingTrips) {
    return (
      <div className="container max-w-2xl mx-auto p-4 space-y-4">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-48 w-full rounded-xl" />)}
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-background pb-24" dir="rtl">
      <div className="p-6">
        <header className="mb-8">
          <h1 className="text-3xl font-black text-foreground flex items-center gap-3">
            <History className="h-8 w-8 text-primary" /> {t('title')}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">{t('subtitle')}</p>
        </header>

        <Tabs defaultValue="active" className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-12 bg-muted/50 p-1 rounded-xl mb-6">
            <TabsTrigger value="active" className="rounded-lg data-[state=active]:bg-background">
              <Calendar className="h-4 w-4 ml-2" /> {t('tabs.active')}
            </TabsTrigger>
            <TabsTrigger value="past" className="rounded-lg data-[state=active]:bg-background">
              <CheckCircle2 className="h-4 w-4 ml-2" /> {t('tabs.past')}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
            {bookings?.filter(b => ['Confirmed', 'Pending-Payment', 'Pending-Carrier-Confirmation'].includes(b.status) && tripsMap.get(b.tripId)?.status !== 'Completed').length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center bg-card/30 rounded-2xl border-2 border-dashed">
                <Ticket className="h-10 w-10 text-muted-foreground/50 mb-4" />
                <h3 className="font-bold text-lg">{t('empty.active')}</h3>
              </div>
            ) : (
              bookings?.filter(b => ['Confirmed', 'Pending-Payment', 'Pending-Carrier-Confirmation'].includes(b.status) && tripsMap.get(b.tripId)?.status !== 'Completed').map(renderBookingCard)
            )}
          </TabsContent>

          <TabsContent value="past" className="space-y-6">
            {bookings?.filter(b => ['Completed', 'Cancelled', 'Rated'].includes(b.status) || tripsMap.get(b.tripId)?.status === 'Completed').length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center bg-card/30 rounded-2xl border-2 border-dashed">
                <History className="h-10 w-10 text-muted-foreground/50 mb-4" />
                <h3 className="font-bold text-lg">{t('empty.past')}</h3>
              </div>
            ) : (
              bookings?.filter(b => ['Completed', 'Cancelled', 'Rated'].includes(b.status) || tripsMap.get(b.tripId)?.status === 'Completed').map(renderBookingCard)
            )}
          </TabsContent>
        </Tabs>
      </div>

      <CancellationDialog isOpen={!!bookingToCancel} onOpenChange={(open) => !open && setBookingToCancel(null)} isCancelling={isCancelling} onConfirm={handleConfirmCancellation} trip={bookingToCancel?.trip} />
      {paymentBooking && <BookingPaymentDialog isOpen={!!paymentBooking} onOpenChange={(open) => !open && setPaymentBooking(null)} trip={paymentBooking.trip} booking={paymentBooking.booking} onConfirm={handleConfirmPayment} isProcessing={isProcessingPayment} />}
      {activeChat && <ChatDialog isOpen={!!activeChat} onOpenChange={(open) => !open && setActiveChat(null)} bookingId={activeChat.booking.id} otherPartyId={activeChat.booking.carrierId} otherPartyName={activeChat.trip.carrierName || 'Captain'} />}
      {qrData && <QRDialog isOpen={!!qrData} onOpenChange={(open) => !open && setQrData(null)} data={qrData} />}
      {ratingTarget && <RateTripDialog isOpen={!!ratingTarget} onOpenChange={(open) => !open && setRatingTarget(null)} bookingId={ratingTarget.booking.id} tripId={ratingTarget.trip.id} carrierId={ratingTarget.booking.carrierId} carrierName={ratingTarget.trip.carrierName || 'Captain'} />}
    </main>
  );
}
