'use client';

import type { UserProfile, Trip, Booking } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Star, Ticket, ChevronDown, Phone, Car, Facebook, Instagram, Video, ShieldCheck, Globe } from 'lucide-react';
import { useMemo, useState, useCallback, memo } from 'react';
import { TripCardBase } from '@/components/trip/trip-card-base';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { CarrierTrustSheet } from './carrier/carrier-trust-sheet';
import { BookingSummarySheet } from '@/components/booking/booking-summary-sheet';
import { EmailConfirmDialog } from '@/components/booking/email-confirm-dialog';
import { useTranslations, useLocale } from 'next-intl';
import { cn, triggerHaptic } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

/**
 * @component CarrierInfo
 * @description SOCIAL TRUST TERMINAL (STERILIZED)
 * [PROTOCOL 88]: حماية الموارد - منع إعادة إنشاء المرجع في كل رندرة
 */
const CarrierInfo = memo(({ trip }: { trip: Trip }) => {
  const t = useTranslations('scheduledTripCard');
  const firestore = useFirestore();
  const [isTrustSheetOpen, setIsTrustSheetOpen] = useState(false);

  const carrierProfileRef = useMemoFirebase(() => {
    if (!firestore || !trip.carrierId) return null;
    return doc(firestore, 'users', trip.carrierId);
  }, [firestore, trip.carrierId]);

  const { data: carrier } = useDoc<UserProfile>(carrierProfileRef);

  const handleOpenTrustSheet = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    triggerHaptic('light');
    setIsTrustSheetOpen(true);
  }, []);

  return (
    <>
      <button onClick={handleOpenTrustSheet} className="flex items-center gap-3 w-full text-right hover:bg-muted/50 p-2 rounded-xl transition-all group">
        <Avatar className="h-10 w-10 border-2 border-background shadow-md group-hover:border-primary/20 transition-all">
          <AvatarImage src={carrier?.photoURL || "/default-avatar.png"} alt={carrier?.officeName || carrier?.firstName || "Carrier Avatar"} />
          <AvatarFallback className="bg-primary/10 text-primary font-black">{carrier?.officeName?.[0] || carrier?.firstName?.[0] || "C"}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-bold group-hover:text-primary transition-colors">
              {carrier?.officeName || carrier?.firstName || trip.carrierName || '...'}
            </p>
            {carrier?.isVerifiedByAgent && <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 fill-emerald-500/10" />}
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
      <CarrierTrustSheet isOpen={isTrustSheetOpen} onClose={() => setIsTrustSheetOpen(false)} carrierId={carrier?.id || null} carrierName={carrier?.officeName || carrier?.firstName} carrierTier={carrier?.ratingStats?.tier} />
    </>
  );
});

CarrierInfo.displayName = 'CarrierInfo';

/**
 * @component CarrierDetailsAccordion
 * @description THE REINFORCED SOCIAL BRIDGE [SCR-2026-002]
 * [PROTOCOL 88]: Uses trip data directly to avoid redundant Firestore reads.
 */
function CarrierDetailsAccordion({ trip }: { trip: Trip }) {
  const [isOpen, setIsOpen] = useState(false);
  const locale = useLocale();

  return (
    <div className="border rounded-xl overflow-hidden text-xs bg-muted/5">
      <button 
        onClick={() => { triggerHaptic('light'); setIsOpen(!isOpen); }} 
        className="w-full flex items-center justify-between px-4 py-3 bg-muted/20 hover:bg-muted/40 transition-colors"
      >
        <div className="flex items-center gap-2 font-black text-primary uppercase tracking-tighter">
          <Globe className="h-4 w-4" />
          <span>هوية الثقة والجسور الاجتماعية</span>
        </div>
        <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform duration-300", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <div className="p-4 space-y-4 bg-background animate-in slide-in-from-top-2 duration-300">
          {/* [P14]: الجراحة الموضعية - تم استئصال قطاع الصور وحقن روابط الثقة */}
          <div className="grid grid-cols-3 gap-2">
            {/* Facebook */}
            {trip.facebookProfile ? (
              <a href={trip.facebookProfile} target="_blank" rel="noreferrer" 
                 className="flex items-center justify-center h-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 hover:bg-blue-100 transition-colors">
                <Facebook className="h-5 w-5" />
              </a>
            ) : (
              <div className="flex items-center justify-center h-10 rounded-xl bg-muted/20 opacity-40 grayscale"><Facebook className="h-5 w-5" /></div>
            )}

            {/* Instagram */}
            {trip.instagramProfile ? (
              <a href={trip.instagramProfile} target="_blank" rel="noreferrer" 
                 className="flex items-center justify-center h-10 rounded-xl bg-pink-50 border border-pink-100 text-pink-600 hover:bg-pink-100 transition-colors">
                <Instagram className="h-5 w-5" />
              </a>
            ) : (
              <div className="flex items-center justify-center h-10 rounded-xl bg-muted/20 opacity-40 grayscale"><Instagram className="h-5 w-5" /></div>
            )}

            {/* TikTok */}
            {trip.tiktokProfile ? (
              <a href={trip.tiktokProfile} target="_blank" rel="noreferrer" 
                 className="flex items-center justify-center h-10 rounded-xl bg-muted/10 border border-muted/20 text-foreground hover:bg-muted/20 transition-colors">
                <Video className="h-5 w-5" />
              </a>
            ) : (
              <div className="flex items-center justify-center h-10 rounded-xl bg-muted/20 opacity-40 grayscale"><Video className="h-5 w-5" /></div>
            )}
          </div>

          <div className="bg-primary/5 p-3 rounded-xl flex gap-2 items-start border border-primary/10">
            <ShieldCheck className="h-3 w-3 text-primary shrink-0 mt-0.5" />
            <p className="text-[9px] leading-tight text-muted-foreground font-bold text-right">
              هذا الناقل مسجل بهوية اجتماعية موثقة. يمكنك مراجعة حساباته الرسمية للتحقق من جودة الخدمة بدلاً من الصور التقليدية.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-2">
              <Car className="h-3.5 w-3.5 text-primary shrink-0" />
              <div className="flex flex-col">
                <span className="font-bold">{trip.vehicleType || 'مركبة معتمدة'}</span>
                <span className="text-[10px] text-muted-foreground ltr">{trip.vehiclePlateNumber || 'لوحة رسمية'}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * @component ScheduledTripCard
 * @description THE REINFORCED SCHEDULING UNIT (STERILIZED)
 */
export function ScheduledTripCard({
  trip, booking, onBookNow, onClosureAction, onCancelBooking, onMessageCarrier, context = 'dashboard'
}: {
  trip: Trip;
  booking?: Booking;
  onBookNow?: (trip: Trip) => void;
  onClosureAction?: (trip: Trip) => void;
  onCancelBooking?: (trip: Trip, booking: Booking) => void;
  onMessageCarrier?: (booking: Booking, trip: Trip) => void;
  context?: 'dashboard' | 'history'
}) {
  const isTripEnded = useMemo(() => {
    const depDate = (trip.departureDate as any)?.toDate?.()
      ? (trip.departureDate as any).toDate()
      : new Date(trip.departureDate || 0);
    const durationHours = (trip as any).estimatedDurationHours || 0;
    const endDate = new Date(depDate.getTime() + durationHours * 60 * 60 * 1000);
    return endDate < new Date();
  }, [trip.departureDate, (trip as any).estimatedDurationHours]);

  const t = useTranslations('scheduledTripCard');
  const firestore = useFirestore();
  const locale = useLocale();
  const { toast } = useToast();

  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const [isBookingSheetOpen, setIsBookingSheetOpen] = useState(false);
  const [confirmedEmail, setConfirmedEmail] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  const carrierRef = useMemoFirebase(() => {
    if (!firestore || !trip.carrierId) return null;
    return doc(firestore, 'users', trip.carrierId);
  }, [firestore, trip.carrierId]);
  const { data: carrierProfile } = useDoc<UserProfile>(carrierRef);

  const countryCode = useMemo(() => {
    return carrierProfile?.operatingCountry || 'JO';
  }, [carrierProfile]);

  const handleBookClick = useCallback(() => {
    triggerHaptic('light');
    setIsBookingSheetOpen(true);
  }, []);

  const handleSheetConfirm = useCallback(() => {
    setIsBookingSheetOpen(false);
    setIsEmailDialogOpen(true);
  }, []);

  const handleEmailConfirmed = useCallback(async (email: string) => {
    if (!firestore) return;
    setIsSendingEmail(true);
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    let tokenDocId: string | null = null;

    try {
      const tokenDoc = await addDoc(collection(firestore, 'booking_tokens'), {
        email,
        tripId: trip.id,
        carrierId: trip.carrierId,
        seatCount: 1,
        status: 'pending',
        createdAt: serverTimestamp(),
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      });
      tokenDocId = tokenDoc.id;
      const confirmUrl = `${origin}/${locale}/confirm-booking?token=${tokenDocId}`;

      const emailRes = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID!,
          template_id: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID!,
          user_id: process.env.NEXT_PUBLIC_EMAILJS_USER_ID!,
          template_params: {
            to_email: email,
            trip_origin: trip.origin || '--',
            trip_destination: trip.destination || '--',
            carrier_name: trip.carrierName || '--',
            ticket_price: `${trip.price} ${trip.currency}`,
            deposit_amount: `${((trip.price ?? 0) * ((trip.depositPercentage ?? 0) / 100)).toFixed(2)}`,
            total_due: `${trip.price} ${trip.currency}`,
            departure_time: trip.departureDate || '--',
            meeting_point: trip.meetingPoint || '--',
            confirm_url: confirmUrl,
          },
        }),
      });

      if (!emailRes.ok) throw new Error(`EmailJS error: ${emailRes.status}`);

      setConfirmedEmail(email);
      setIsEmailDialogOpen(false);
      toast({ title: 'تم إرسال رسالة التحقق! ✉️', description: `تحقق من بريدك ${email} واضغط على "استكمال الحجز"` });

    } catch (error: any) {
      if (tokenDocId) {
        const confirmUrl = `${origin}/${locale}/confirm-booking?token=${tokenDocId}`;
        toast({ title: 'فشل إرسال الإيميل ⚠️', description: `يمكنك استكمال الحجز مباشرة من هذا الرابط`, action: (<Button size="sm" onClick={() => window.open(confirmUrl, '_blank')}>استكمل الحجز</Button>) });
        setIsEmailDialogOpen(false);
      } else {
        toast({ variant: 'destructive', title: 'فشل إرسال الإيميل', description: 'تحقق من الإيميل وحاول مرة أخرى' });
      }
    } finally {
      setIsSendingEmail(false);
    }
  }, [firestore, trip, locale, toast]);

  const hasSeats = trip.availableSeats && trip.availableSeats > 0;

  return (
    <>
      <TripCardBase trip={trip} headerAction={context === 'dashboard' ? <CarrierInfo trip={trip} /> : undefined}>
        {context === 'dashboard' && (
          <div className="space-y-3">
            <CarrierDetailsAccordion trip={trip} />
            {isTripEnded ? (
              <div className="w-full mt-2 p-3 bg-muted/50 rounded-xl text-center text-xs text-muted-foreground font-black uppercase tracking-widest border border-dashed border-muted-foreground/20">
                🚫 {t('noSeats')}
              </div>
            ) : (
              <Button size="lg" className="w-full font-black text-lg h-14 rounded-2xl shadow-xl hover:scale-[1.02] active:scale-95 transition-all mt-2" onClick={handleBookClick} disabled={!hasSeats || isSendingEmail}>
                {!hasSeats ? t('noSeats') : (
                  <><Ticket className='ml-2 h-5 w-5' />{t('bookSeat')} ({trip.price} {trip.currency})</>
                )}
              </Button>
            )}
          </div>
        )}

        {context === 'history' && (
          <div className="flex flex-col gap-3">
            {onClosureAction && (
              <Button size="lg" variant="default" className="w-full bg-primary text-black font-black h-12 rounded-xl" onClick={() => onClosureAction(trip)}>
                <Flag className="ml-2 h-4 w-4" />{t('closure')}
              </Button>
            )}
            <div className="grid grid-cols-2 gap-2">
                {onCancelBooking && booking && (
                <Button size="sm" variant="destructive" className="rounded-xl h-10 font-bold" onClick={() => onCancelBooking(trip, booking)}>
                    <Ban className="ml-2 h-4 w-4" />{t('cancel')}
                </Button>
                )}
                {booking?.status === 'Confirmed' && onMessageCarrier && (
                <Button size="sm" variant="outline" className="rounded-xl h-10 font-bold border-primary/20" onClick={() => onMessageCarrier(booking, trip)}>
                    <MessageSquare className="ml-2 h-4 w-4" />{t('messageCarrier')}
                </Button>
                )}
            </div>
          </div>
        )}
      </TripCardBase>

      {isBookingSheetOpen && (
        <BookingSummarySheet
          isOpen={isBookingSheetOpen}
          onClose={() => setIsBookingSheetOpen(false)}
          onConfirm={handleSheetConfirm}
          trip={trip}
          confirmedEmail={confirmedEmail}
          countryCode={countryCode}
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
