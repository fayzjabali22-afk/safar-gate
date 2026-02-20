'use client';

/**
 * @file src/components/scheduled-trip-card.tsx
 * @description TRIP CARD [STERILIZED SC-417]
 * Protocol 18: Dumb UI Doctrine. All Firebase marrow extracted.
 * Protocol 14: CSS Freeze (Visual integrity maintained).
 */

import type { UserProfile, Trip, Booking } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Flag, Ban, MessageSquare, Star, Ticket, CheckCircle2, Wallet, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { TripCardBase } from '@/components/trip/trip-card-base';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { BookingSummarySheet } from '@/components/booking/booking-summary-sheet';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';

// Dumb UI: CarrierInfo now accepts its data as props instead of fetching it.
function CarrierInfo({ 
    carrierName, 
    carrierImage, 
    carrierTier, 
    ratingAverage, 
    ratingCount, 
    isCalculatingTier,
    onShowTrust 
}: { 
    carrierName?: string;
    carrierImage?: string;
    carrierTier?: string;
    ratingAverage?: number;
    ratingCount?: number;
    isCalculatingTier?: boolean;
    onShowTrust: () => void;
}) {
    const t = useTranslations('scheduledTripCard');

    return (
        <button 
            onClick={(e) => { e.stopPropagation(); onShowTrust(); }}
            className="flex items-center gap-3 w-full text-right hover:bg-muted/50 p-2 rounded-md transition-colors"
        >
            <Avatar className="h-10 w-10 border-2 border-background">
                <AvatarImage src={carrierImage ?? ''} alt={carrierName || ''} />
                <AvatarFallback>{carrierName?.[0] || 'C'}</AvatarFallback>
            </Avatar>

            <div className="flex-1">
                <div className="flex items-center justify-between">
                    <p className="text-sm font-bold">{carrierName}</p>
                    {isCalculatingTier ? (
                        <div className="h-4 w-12 bg-yellow-500/40 animate-pulse rounded-full border border-yellow-500/20" />
                    ) : carrierTier && (
                        <Badge variant="outline" className="text-[8px] h-4 px-1.5 border-primary/30 text-primary font-mono font-black tracking-tighter">
                            {carrierTier}
                        </Badge>
                    )}
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1 text-amber-500">
                        <Star className="h-3 w-3 fill-current" />
                        <span>{ratingAverage?.toFixed(1) || t('new')}</span>
                    </div>
                    <span>•</span>
                    <span>{ratingCount || 0} {t('ratings')}</span>
                </div>
            </div>
        </button>
    );
}

export function ScheduledTripCard({ 
    trip,
    booking,
    carrierData, 
    onBookNow, 
    onClosureAction,
    onCancelBooking,
    onMessageCarrier,
    onShowTrust,   
    context = 'dashboard' 
}: { 
    trip: Trip; 
    booking?: Booking;
    carrierData?: UserProfile | null;
    onBookNow?: (trip: Trip) => void; 
    onClosureAction?: (trip: Trip) => void;
    onCancelBooking?: (trip: Trip, booking: Booking) => void;
    onMessageCarrier?: (booking: Booking, trip: Trip) => void;
    onShowTrust?: (carrierId: string) => void;
    context?: 'dashboard' | 'history' 
}) {
  const t = useTranslations('scheduledTripCard');
  const [isBookingSheetOpen, setIsBookingSheetOpen] = useState(false);

  const isConfirmed = booking?.status === 'Confirmed';
  const isCompleted = booking?.status === 'Completed' || trip.status === 'Completed';
  const isBookable = context === 'dashboard' && onBookNow;
  const hasSeats = trip.availableSeats !== undefined && trip.availableSeats > 0;

  return (
    <>
      <TripCardBase 
          trip={trip} 
          headerAction={ (isBookable || context === 'history') && (
            <CarrierInfo 
                carrierName={carrierData?.firstName || trip.carrierName} 
                carrierImage={carrierData?.photoURL}
                carrierTier={carrierData?.ratingStats?.tier}
                ratingAverage={carrierData?.ratingStats?.average}
                ratingCount={carrierData?.ratingStats?.count}
                isCalculatingTier={booking?.reviewStatus === 'Processing'}
                onShowTrust={() => {
                    if (carrierData?.id) onShowTrust?.(carrierData.id);
                    else if (trip.carrierId) onShowTrust?.(trip.carrierId);
                }}
            />
          ) }
      >
        {isBookable && (
          <div className="space-y-2">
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
              <Button size="lg" className="w-full font-bold" onClick={() => setIsBookingSheetOpen(true)} disabled={!hasSeats}>
                  {!hasSeats ? t('noSeats') : <><Ticket className='ml-2 h-4 w-4' /> {t('bookSeat')} ({trip.price} {trip.currency})</>}
              </Button>
          </div>
        )}

        {context === 'history' && (
            <div className="space-y-2">
              {onClosureAction && <Button size="sm" className="w-full bg-accent hover:bg-accent/90" onClick={() => onClosureAction(trip)}><Flag className="ml-2 h-4 w-4"/> {t('closure')}</Button>}
              {onCancelBooking && booking && !isCompleted && booking.status !== 'Cancelled' && <Button size="sm" variant="destructive" className="w-full" onClick={() => onCancelBooking(trip, booking)}><Ban className="ml-2 h-4 w-4" /> {t('cancel')}</Button>}
              {isConfirmed && !isCompleted && onMessageCarrier && <Button size="sm" variant="outline" className="w-full" onClick={() => onMessageCarrier(booking!, trip)}><MessageSquare className="ml-2 h-4 w-4" /> {t('messageCarrier')}</Button>}
              {isCompleted && booking?.status === 'Rated' && <div className="flex items-center justify-center gap-2 p-2 bg-green-500/10 text-green-600 rounded-lg text-xs font-bold border border-green-500/20"><CheckCircle2 className="h-4 w-4" /> {t('completedAndRated')}</div>}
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
