'use client';

/**
 * @component ScheduledTripCard
 * @description THE REINFORCED SOVEREIGN TICKET (V22.0 - STERILIZED)
 * [SCR-2026-083]: Purged Mohamed's duplication debt. Implemented SSOT via FinancialLogic.
 * Protocol 16: Dumb UI. Protocol 88: Zero-Waste Rendering.
 */

import React, { useState, useCallback, useMemo, memo } from 'react';
import type { UserProfile, Trip } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Star, Ticket, ShieldCheck } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { doc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { CarrierTrustSheet } from './carrier/carrier-trust-sheet';
import { BookingSummarySheet } from '@/components/booking/booking-summary-sheet';
import { EmailConfirmDialog } from '@/components/booking/email-confirm-dialog';
import { useTranslations, useLocale } from 'next-intl';
import { cn, triggerHaptic } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { EMAILJS_CONFIG } from '@/lib/emailjs';
import { TripCardBase } from '@/components/trip/trip-card-base';
import { formatCurrency } from '@/lib/formatters';
import { FinancialLogic } from '@/lib/financial-logic';

const CarrierInfo = memo(({ trip }: { trip: Trip }) => {
  const t = useTranslations('scheduledTripCard');
  const firestore = useFirestore();
  const { user } = useUser();
  const [isTrustSheetOpen, setIsTrustSheetOpen] = useState(false);

  const carrierProfileRef = useMemoFirebase(() => {
    if (!user || !firestore || !trip.carrierId) return null;
    return doc(firestore, 'users', trip.carrierId);
  }, [user, firestore, trip.carrierId]);

  const { data: carrier } = useDoc<UserProfile>(carrierProfileRef);

  const handleOpenTrustSheet = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    triggerHaptic('light');
    if (!user) return;
    setIsTrustSheetOpen(true);
  }, [user]);

  return (
    <>
      <button onClick={handleOpenTrustSheet} className="flex items-center gap-3 w-full text-right hover:bg-muted/50 p-2 rounded-xl transition-all group" type="button">
        <Avatar className="h-10 w-10 border-2 border-background shadow-md group-hover:border-primary/20 transition-all">
          <AvatarImage src={user ? (carrier?.photoURL || "/default-avatar.png") : "/default-avatar.png"} alt={carrier?.officeName || carrier?.firstName || trip.carrierName || "Carrier"} />
          <AvatarFallback className="bg-primary/10 text-primary font-black">{carrier?.officeName?.[0] || carrier?.firstName?.[0] || "C"}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className="text-base font-black text-white group-hover:text-primary transition-colors tracking-tight italic">
              {carrier?.officeName || carrier?.firstName || trip.carrierName || '...'}
            </p>
            {user && carrier?.isVerifiedByAgent && <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 fill-emerald-500/10" />}
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1 text-amber-500">
              <Star className="h-3 w-3 fill-current" />
              <span>{user ? (carrier?.ratingStats?.average?.toFixed(1) || t('new')) : t('new')}</span>
            </div>
            <span>•</span>
            <span>{user ? (carrier?.ratingStats?.count || 0) : 0} {t('ratings')}</span>
          </div>
        </div>
      </button>
      {user && (
        <CarrierTrustSheet 
          isOpen={isTrustSheetOpen} 
          onClose={() => setIsTrustSheetOpen(false)} 
          carrierId={carrier?.id || null} 
          carrierName={carrier?.officeName || carrier?.firstName} 
          carrierTier={carrier?.ratingStats?.tier} 
        />
      )}
    </>
  );
});

CarrierInfo.displayName = 'CarrierInfo';

export function ScheduledTripCard({ trip, onBookNow, context = 'dashboard' }: { trip: Trip; onBookNow?: (trip: Trip) => void; context?: 'dashboard' | 'history' }) {
  const t = useTranslations('scheduledTripCard');
  const firestore = useFirestore();
  const { user } = useUser();
  const locale = useLocale();
  const { toast } = useToast();

  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const [isBookingSheetOpen, setIsBookingSheetOpen] = useState(false);
  const [confirmedEmail, setConfirmedEmail] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  const isTripEnded = useMemo(() => {
    const depDate = new Date(trip.departureDate);
    const duration = trip.estimatedDurationHours || 0;
    return new Date(depDate.getTime() + duration * 60 * 60 * 1000) < new Date();
  }, [trip.departureDate, trip.estimatedDurationHours]);

  const carrierRef = useMemoFirebase(() => (user && firestore && trip.carrierId) ? doc(firestore, 'users', trip.carrierId) : null, [user, firestore, trip.carrierId]);
  const { data: carrierProfile } = useDoc<UserProfile>(carrierRef);

  const handleBookClick = useCallback(() => {
    triggerHaptic('light');
    if (onBookNow) { onBookNow(trip); return; }
    setIsBookingSheetOpen(true);
  }, [onBookNow, trip]);

  const handleEmailConfirmed = useCallback(async (email: string) => {
    if (!firestore) return;
    setIsSendingEmail(true);
    try {
      const tokenDoc = await addDoc(collection(firestore, 'booking_tokens'), {
        email, tripId: trip.id, carrierId: trip.carrierId, seatCount: 1, status: 'pending',
        createdAt: serverTimestamp(), expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      });
      const confirmUrl = `${window.location.origin}/${locale}/confirm-booking?token=${tokenDoc.id}`;
      await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: EMAILJS_CONFIG.serviceId, template_id: EMAILJS_CONFIG.templateId, user_id: EMAILJS_CONFIG.userId,
          template_params: { 
            to_email: email, 
            trip_origin: trip.origin, 
            trip_destination: trip.destination, 
            carrier_name: trip.carrierName, 
            ticket_price: FinancialLogic.formatCurrency(trip.price || 0, trip.currency), 
            confirm_url: confirmUrl 
          }
        }),
      });
      setConfirmedEmail(email);
      setIsEmailDialogOpen(false);
      toast({ title: 'تم إرسال رسالة التحقق! ✉️' });
    } catch (error) {
      toast({ variant: 'destructive', title: 'فشل إرسال الإيميل' });
    } finally { setIsSendingEmail(false); }
  }, [firestore, trip, locale, toast]);

  return (
    <>
      <TripCardBase trip={trip} headerAction={context === 'dashboard' ? <CarrierInfo trip={trip} /> : undefined}>
        {isTripEnded ? (
          <div className="w-full p-4 bg-white/5 rounded-2xl text-center text-[10px] text-muted-foreground font-black uppercase tracking-widest border border-dashed border-white/10 shadow-inner">🚫 {t('noSeats')}</div>
        ) : (
          <Button size="lg" className={cn("w-full font-black text-xl h-16 rounded-[1.5rem] shadow-xl hover:scale-[1.02] active:scale-95 transition-all gap-3", !(trip.availableSeats || 0) ? "bg-muted text-muted-foreground" : "bg-primary text-black")} onClick={handleBookClick} disabled={!(trip.availableSeats || 0) || isSendingEmail}>
            {!(trip.availableSeats || 0) ? t('noSeats') : <><Ticket className='h-6 w-6' />{t('bookSeat')} ({FinancialLogic.formatCurrency(trip.price || 0, trip.currency)})</>}
          </Button>
        )}
      </TripCardBase>

      {isBookingSheetOpen && (
        <BookingSummarySheet 
          isOpen={isBookingSheetOpen} 
          onClose={() => setIsBookingSheetOpen(false)} 
          onConfirm={() => setIsEmailDialogOpen(true)} 
          trip={trip} 
          confirmedEmail={confirmedEmail} 
          countryCode={carrierProfile?.operatingCountry} 
        />
      )}
      {isEmailDialogOpen && (
        <EmailConfirmDialog 
          isOpen={isEmailDialogOpen} 
          onClose={() => setIsEmailDialogOpen(false)} 
          onConfirm={handleEmailConfirmed} 
          trip={trip} 
        />
      )}
    </>
  );
}
