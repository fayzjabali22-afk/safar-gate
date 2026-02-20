'use client';

/**
 * @file src/components/scheduled-trip-card.tsx
 * @description SOVEREIGN TRIP CARD [STERILIZED SC-405]
 * Features: Unified i18n, Reactive Pulse Monitor (Closed-Loop), and Zero CLS.
 */

import type { UserProfile, Trip, Booking } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Flag, Ban, MessageSquare, ShieldCheck, Wallet, Star, Ticket, CheckCircle2 } from 'lucide-react';
import { useMemo, useState, useEffect } from 'react';
import { TripCardBase } from '@/components/trip/trip-card-base';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { useDoc, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { CarrierTrustSheet } from './carrier/carrier-trust-sheet';
import { BookingSummarySheet } from '@/components/booking/booking-summary-sheet';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';

function CarrierInfo({ trip }: { trip: Trip }) {
    const t = useTranslations('scheduledTripCard');
    const firestore = useFirestore();
    const [isTrustSheetOpen, setIsTrustSheetOpen] = useState(false);
    const [isCalculatingTier, setIsCalculatingTier] = useState(false);

    const carrierProfileRef = useMemo(() => {
        if (!firestore || !trip.carrierId) return null;
        return doc(firestore, 'users', trip.carrierId);
    }, [firestore, trip.carrierId]);
    
    const { data: carrier } = useDoc<UserProfile>(carrierProfileRef);

    useEffect(() => {
      if (!trip.carrierId) return;
      
      const checkCalculationState = () => {
        const initialCountStr = sessionStorage.getItem(`is_calculating_tier_${trip.carrierId}`);
        if (!initialCountStr) {
          setIsCalculatingTier(false);
          return;
        }

        const initialCount = parseInt(initialCountStr, 10);
        const currentCount = carrier?.ratingStats?.count || 0;

        // --- [SC-405] Reactive Pulse Monitor ---
        // إذا زاد العداد الحقيقي القادم من السحاب، ننهي الوميض فوراً ونعود للحقيقة
        if (currentCount > initialCount) {
          sessionStorage.removeItem(`is_calculating_tier_${trip.carrierId}`);
          setIsCalculatingTier(false);
        } else {
          setIsCalculatingTier(true);
        }
      };

      checkCalculationState();
      window.addEventListener('tier_calculation_started', checkCalculationState);
      window.addEventListener('tier_calculation_ended', checkCalculationState);

      return () => {
        window.removeEventListener('tier_calculation_started', checkCalculationState);
        window.removeEventListener('tier_calculation_ended', checkCalculationState);
      };
    }, [trip.carrierId, carrier?.ratingStats?.count]);

    return (
        <>
            <button 
                onClick={(e) => { e.stopPropagation(); setIsTrustSheetOpen(true); }}
                className="flex items-center gap-3 w-full text-right hover:bg-muted/50 p-2 rounded-md transition-colors"
            >
                <Avatar className="h-10 w-10 border-2 border-background">
                    <AvatarImage src={carrier?.photoURL ?? ''} alt={carrier?.firstName || ''} />
                    <AvatarFallback>{carrier?.firstName?.[0] || 'C'}</AvatarFallback>
                </Avatar>

                <div className="flex-1">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-bold">{carrier?.firstName || trip.carrierName}</p>
                        
                        {isCalculatingTier ? (
                            <div className="h-4 w-12 bg-yellow-500/40 animate-pulse rounded-full border border-yellow-500/20 shadow-[0_0_8px_rgba(234,179,8,0.15)]" />
                        ) : carrier?.ratingStats?.tier && (
                            <Badge variant="outline" className="text-[8px] h-4 px-1.5 border-primary/30 text-primary font-mono font-black tracking-tighter">
                                {carrier.ratingStats.tier}
                            </Badge>
                        )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1 text-amber-500">
                            <Star className="h-3 w-3 fill-current" />
                            <span>{carrier?.ratingStats?.average?.toFixed(1) || t('new')}</span>
                        </div>
                        <span>•</span>
                        <span>{carrier?.ratingStats?.count || 0} {t('ratings')}</span>
                    </div>
                </div>
            </button>
            
            <CarrierTrustSheet 
                isOpen={isTrustSheetOpen} 
                onClose={() => setIsTrustSheetOpen(false)} 
                carrierId={carrier?.id || null} 
                carrierName={carrier?.firstName}
                carrierTier={carrier?.ratingStats?.tier}
            />
        </>
    );
}

export function ScheduledTripCard({ 
    trip,
    booking,
    onBookNow, 
    onClosureAction,
    onCancelBooking,
    onMessageCarrier,
    context = 'dashboard' 
}: { 
    trip: Trip; 
    booking?: Booking;
    onBookNow?: (trip: Trip) => void; 
    onClosureAction?: (trip: Trip) => void;
    onCancelBooking?: (trip: Trip, booking: Booking) => void;
    onMessageCarrier?: (booking: Booking, trip: Trip) => void;
    context?: 'dashboard' | 'history' 
}) {
  const t = useTranslations('scheduledTripCard');
  const [isBookingSheetOpen, setIsBookingSheetOpen] = useState(false);

  const isConfirmed = booking?.status === 'Confirmed';
  const isCompleted = booking?.status === 'Completed' || trip.status === 'Completed';
  const isMessageable = context === 'history' && isConfirmed && !isCompleted && onMessageCarrier;
  const isBookable = context === 'dashboard' && onBookNow;
  const hasSeats = trip.availableSeats !== undefined && trip.availableSeats > 0;

  return (
    <>
      <TripCardBase 
          trip={trip} 
          headerAction={ isBookable || context === 'history' ? <CarrierInfo trip={trip} /> : undefined }
      >
        {isBookable && (
          <>
              <div className="grid grid-cols-2 gap-2 text-xs">
                  <Button size="sm" variant="outline" className="w-full h-auto py-2 flex-col gap-1">
                      <Wallet className="h-4 w-4" />
                      {t('deposit')}: {trip.depositPercentage || 0}%
                  </Button>
                  <Button size="sm" variant="outline" className="w-full h-auto py-2 flex-col gap-1">
                      <ShieldCheck className="h-4 w-4" />
                      {t('terms')}
                  </Button>
              </div>
              <Button size="lg" className="w-full font-bold mt-2" onClick={() => setIsBookingSheetOpen(true)} disabled={!hasSeats}>
                  {!hasSeats ? t('noSeats') : (
                      <>
                          <Ticket className='ml-2 h-4 w-4' />
                          {t('bookSeat')} ({trip.price} {trip.currency})
                      </>
                  )}
              </Button>
          </>
        )}

        {context === 'history' && (
            <div className="space-y-2">
              {onClosureAction && (
                  <Button size="sm" variant="default" className="w-full bg-accent hover:bg-accent/90" onClick={() => onClosureAction(trip)}>
                      <Flag className="ml-2 h-4 w-4"/>
                      {t('closure')}
                  </Button>
              )}
              {onCancelBooking && booking && !isCompleted && booking.status !== 'Cancelled' && (
                  <Button size="sm" variant="destructive" className="w-full" onClick={() => onCancelBooking(trip, booking)}>
                      <Ban className="ml-2 h-4 w-4" />
                      {t('cancel')}
                  </Button>
              )}
              {isMessageable && (
                  <Button size="sm" variant="outline" className="w-full" onClick={() => onMessageCarrier(booking!, trip)}>
                      <MessageSquare className="ml-2 h-4 w-4" />
                      {t('messageCarrier')}
                  </Button>
              )}
              {isCompleted && booking?.status === 'Rated' && (
                  <div className="flex items-center justify-center gap-2 p-2 bg-green-500/10 text-green-600 rounded-lg text-xs font-bold border border-green-500/20">
                      <CheckCircle2 className="h-4 w-4" />
                      {t('completedAndRated')}
                  </div>
              )}
            </div>
        )}
      </TripCardBase>
      
      {isBookable && isBookingSheetOpen && (
        <BookingSummarySheet
            isOpen={isBookingSheetOpen}
            onClose={() => setIsBookingSheetOpen(false)}
            onConfirm={() => { setIsBookingSheetOpen(false); onBookNow?.(trip); }}
            trip={trip}
            countryCode="JO"
        />
      )}
    </>
  );
}
