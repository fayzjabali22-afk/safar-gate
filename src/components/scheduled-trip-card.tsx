'use client';

import type { UserProfile, Trip, Booking } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Flag, Ban, MessageSquare, ShieldCheck, Wallet, Star, Ticket, CheckCircle2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { TripCardBase } from '@/components/trip/trip-card-base';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { useDoc, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { CarrierTrustSheet } from './carrier/carrier-trust-sheet';
import { BookingSummarySheet } from '@/components/booking/booking-summary-sheet';
import { getCityName } from '@/lib/constants';

// Carrier Info Display Component remains unchanged.
function CarrierInfo({ trip }: { trip: Trip }) {
    const firestore = useFirestore();
    const [isTrustSheetOpen, setIsTrustSheetOpen] = useState(false);

    const carrierProfileRef = useMemo(() => {
        if (!firestore || !trip.carrierId) return null;
        return doc(firestore, 'users', trip.carrierId);
    }, [firestore, trip.carrierId]);
    
    const { data: liveCarrier } = useDoc<UserProfile>(carrierProfileRef);
    const carrier = liveCarrier; 

    const handleOpenTrustSheet = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsTrustSheetOpen(true);
    };

    return (
        <>
            <button 
                onClick={handleOpenTrustSheet}
                className="flex items-center gap-3 w-full text-right hover:bg-muted/50 p-2 rounded-md transition-colors"
            >
              
                <Avatar className="h-10 w-10 border-2 border-background">
                    <AvatarImage src={carrier?.photoURL ?? '/avatar-placeholder.png'} alt={''} />
                    <AvatarFallback>{carrier?.firstName?.[0] || 'C'}</AvatarFallback>
                </Avatar>

                <div className="flex-1">
                    <p className="text-sm font-bold">{carrier?.firstName || trip.carrierName}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1 text-amber-500">
                            <Star className="h-3 w-3 fill-current" />
                            <span>{carrier?.ratingStats?.average?.toFixed(1) || 'جديد'}</span>
                        </div>
                        <span>•</span>
                        <span>{carrier?.ratingStats?.count || 0} تقييم</span>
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
  const [isBookingSheetOpen, setIsBookingSheetOpen] = useState(false);

  const handleBookClick = () => {
    // Interception: This now only opens the financial summary sheet.
    setIsBookingSheetOpen(true);
  };

  const handleConfirmBooking = () => {
    // Execution: After financial confirmation, proceed to the real booking logic.
    if (onBookNow) {
        onBookNow(trip);
    }
    setIsBookingSheetOpen(false);
  };
  
  const isConfirmed = booking?.status === 'Confirmed';
  const isCompleted = booking?.status === 'Completed' || trip.status === 'Completed';
  const isMessageable = context === 'history' && isConfirmed && !isCompleted && onMessageCarrier;
  const isBookable = context === 'dashboard' && onBookNow;
  const hasSeats = trip.availableSeats && trip.availableSeats > 0;

  return (
    <>
      <TripCardBase 
          trip={trip} 
          headerAction={ isBookable ? <CarrierInfo trip={trip} /> : undefined }
      >
        {isBookable && (
          <>
              <div className="grid grid-cols-2 gap-2 text-xs">
                  <Button size="sm" variant="outline" className="w-full h-auto py-2 flex-col gap-1">
                      <Wallet className="h-4 w-4" />
                      العربون: {trip.depositPercentage || 0}%
                  </Button>
                  <Button size="sm" variant="outline" className="w-full h-auto py-2 flex-col gap-1">
                      <ShieldCheck className="h-4 w-4" />
                      الشروط
                  </Button>
              </div>
              <Button size="lg" className="w-full font-bold mt-2" onClick={handleBookClick} disabled={!hasSeats}>
                  {!hasSeats ? 'لا توجد مقاعد متاحة' : (
                      <>
                          <Ticket className='ml-2 h-4 w-4' />
                          حجز مقعد ({trip.price} {trip.currency})
                      </>
                  )}
              </Button>
          </>
        )}

        {context === 'history' && (
            <>
              {onClosureAction && (
                  <Button size="sm" variant="default" className="w-full bg-accent hover:bg-accent/90" onClick={() => onClosureAction(trip)}>
                      <Flag className="ml-2 h-4 w-4"/>
                      إجراءات إغلاق الرحلة
                  </Button>
              )}
              {onCancelBooking && booking && !isCompleted && booking.status !== 'Cancelled' && (
                  <Button size="sm" variant="destructive" className="w-full" onClick={() => onCancelBooking(trip, booking)}>
                      <Ban className="ml-2 h-4 w-4" />
                      إلغاء الحجز
                  </Button>
              )}
              {isMessageable && (
                  <Button size="sm" variant="outline" className="w-full" onClick={() => onMessageCarrier(booking!, trip)}>
                      <MessageSquare className="ml-2 h-4 w-4" />
                      مراسلة الناقل
                  </Button>
              )}
              {isCompleted && booking?.status === 'Rated' && (
                  <div className="flex items-center justify-center gap-2 p-2 bg-green-500/10 text-green-600 rounded-lg text-xs font-bold border border-green-500/20">
                      <CheckCircle2 className="h-4 w-4" />
                      تمت الرحلة والتقييم بنجاح
                  </div>
              )}
            </>
        )}
      </TripCardBase>
      
      {isBookable && isBookingSheetOpen && (
        <BookingSummarySheet
            isOpen={isBookingSheetOpen}
            onClose={() => setIsBookingSheetOpen(false)}
            onConfirm={handleConfirmBooking}
            tripDetails={{
                origin: getCityName(trip.origin),
                destination: getCityName(trip.destination),
                carrierName: trip.carrierName || 'الناقل'
            }}
            countryCode="JO"
        />
      )}
    </>
  );
}
