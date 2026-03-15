
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { UserCheck, MapPin, CreditCard, MessageSquare, Flag, Ban, CheckCircle2, QrCode, Printer, FileText, ArrowRightLeft, Clock, Loader2 } from 'lucide-react';
import type { Trip, Booking, UserProfile } from '@/lib/data';
import { getCityName } from '@/lib/constants';
import { formatDate } from '@/lib/formatters';
import { FinancialLogic } from '@/lib/financial-logic';
import { useMemo, useState, useEffect } from 'react';
import { isPast } from 'date-fns';
import { cn } from '@/lib/utils';
import { QRDialog } from './qr-dialog';
import { PrintableTicket } from './printable-ticket';
import { useLocale } from 'next-intl';
import { useTripActions } from '@/hooks/use-trip-actions';

interface HeroTicketProps {
    trip: Trip;
    booking: Booking;
    carrierProfile?: UserProfile | null; // [SC-687] Injected Identity
    onRateTrip: (trip: Trip) => void;
    onCancelBooking: (trip: Trip, booking: Booking) => void;
    onMessageCarrier: () => void;
    onMessageGroup: () => void;
}

type TicketState = 'scheduled' | 'active' | 'archived';

const STATE_STYLES = {
    scheduled: { card: "border-primary", header: "from-blue-600 to-blue-800", badge: "bg-primary", badgeText: "تذكرة مؤكدة" },
    active: { card: "border-green-500 ring-1 ring-green-500/50", header: "from-green-600 to-green-800", badge: "bg-green-500 animate-pulse", badgeText: "الرحلة جارية الآن 🚌" },
    archived: { card: "border-muted-foreground/30 grayscale opacity-90", header: "from-slate-700 to-slate-900", badge: "bg-muted-foreground", badgeText: "مكتملة" }
};

/**
 * @component HeroTicket
 * @description THE REINFORCED LOOSE COUPLED HERO (DIAMOND STERILIZED - SC-687)
 * [SC-687]: Component is now a "Dumb UI" island. No internal data fetching.
 * Protocol 43: No Hard-wiring to Firestore.
 */
export const HeroTicket = ({ trip, booking, carrierProfile, onRateTrip, onCancelBooking, onMessageCarrier, onMessageGroup }: HeroTicketProps) => {
    const locale = useLocale();
    const { travelerConfirmArrival, isProcessing } = useTripActions();
    const [ticketState, setTicketState] = useState<TicketState>('scheduled');
    const [isQROpen, setIsQROpen] = useState(false);
    const [isPrintOpen, setIsPrintOpen] = useState(false);

    useEffect(() => {
        const departureDate = new Date(trip.departureDate);
        if (booking.status === 'Completed' || booking.status === 'Cancelled' || trip.status === 'Completed' || trip.status === 'Cancelled') {
            setTicketState('archived');
        } else if (isPast(departureDate)) {
            setTicketState('active');
        } else {
            setTicketState('scheduled');
        }
    }, [trip.departureDate, trip.status, booking.status]);

    const displayCarrierName = carrierProfile?.firstName || trip.carrierName;
    const isTransferred = trip.transferStatus === 'Transferred';

    const currentTotalPrice = booking.totalPrice;
    const depositAmount = useMemo(() => FinancialLogic.calculateDeposit(currentTotalPrice, trip.depositPercentage), [currentTotalPrice, trip.depositPercentage]);
    const remainingAmount = useMemo(() => FinancialLogic.calculateRemaining(currentTotalPrice, depositAmount), [currentTotalPrice, depositAmount]);

    const currentStyle = STATE_STYLES[ticketState];
    const isConfirming = isProcessing === `traveler-confirm-${trip.id}`;

    return (
        <>
            <Card className={cn("bg-gradient-to-br shadow-lg mb-6 transition-all duration-700 relative overflow-hidden", currentStyle.card)}>
                <div className="absolute top-4 left-4 z-10 flex gap-2 no-print">
                    <Button variant="outline" size="icon" className="rounded-full h-10 w-10 bg-white/10 hover:bg-white/30 border-white/20 text-white backdrop-blur-md" onClick={() => setIsPrintOpen(true)} title="طباعة التذكرة الرسمية">
                        <Printer className="h-5 w-5" />
                    </Button>
                    <Button variant="outline" size="icon" className="rounded-full h-10 w-10 bg-white/10 hover:bg-white/30 border-white/20 text-white backdrop-blur-md" onClick={() => setIsQROpen(true)} title="ختم العبور الرقمي">
                        <QrCode className="h-5 w-5" />
                    </Button>
                </div>

                <CardHeader className={cn("text-white transition-colors duration-700", currentStyle.header)}>
                    <Badge variant="default" className={cn("w-fit mb-2 shadow-sm border-0", currentStyle.badge)}>
                        {booking.status === 'Cancelled' ? 'ملغاة' : currentStyle.badgeText}
                    </Badge>
                    <CardTitle className="pt-1 text-xl">{getCityName(trip.origin, locale)} <span className="text-white/70 mx-1">◄</span> {getCityName(trip.destination, locale)}</CardTitle>
                </CardHeader>

                <CardContent className="space-y-4 text-sm pt-4">
                    {isTransferred && (
                        <div className="p-2 text-xs bg-orange-100 border border-orange-300 text-orange-800 rounded-lg flex items-center gap-2">
                            <ArrowRightLeft className="h-4 w-4" />
                            <span>تنبيه: تم نقل هذه الرحلة إلى كابتن جديد.</span>
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-2">
                        {booking.passengersDetails?.map((pax, idx) => (
                            <div key={idx} className="flex items-center justify-between p-2 bg-primary/5 border border-primary/10 rounded-md">
                                <span className="font-bold">{pax.name}</span>
                                <Badge variant="outline" className="font-mono text-[10px] gap-1">
                                    <FileText className="h-3 w-3" />
                                    {pax.documentNumber}
                                </Badge>
                            </div>
                        ))}
                    </div>

                    <div className="p-3 bg-background/50 rounded-lg border border-primary/20 space-y-2">
                        <p className="font-bold text-xs flex items-center gap-1 text-muted-foreground"><UserCheck className="h-4 w-4 text-primary" /> بيانات الناقل</p>
                        {!carrierProfile && !trip.carrierName ? <Skeleton className="h-8 w-full" /> : (
                            <>
                                <div className="flex justify-between items-center text-xs"><span>اسم الناقل:</span><span className="font-bold text-base">{displayCarrierName}</span></div>
                                <div className="flex justify-between items-center text-xs"><span>رقم الهاتف:</span>{carrierProfile?.phoneNumber ? <a href={`tel:${carrierProfile.phoneNumber}`} className="font-bold hover:underline ltr">{carrierProfile.phoneNumber}</a> : <span className="font-bold">عبر الدردشة فقط</span>}</div>
                                {carrierProfile?.officeName && (
                                    <div className="flex justify-between items-center text-xs">
                                        <span>المكتب:</span><span className="font-bold">{carrierProfile.officeName}</span>
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    <div className="p-3 bg-background/50 rounded-lg border border-primary/20 space-y-2">
                        <p className="font-bold text-xs flex items-center gap-1 text-muted-foreground"><MapPin className="h-4 w-4 text-primary" /> نقطة وتوقيت الانطلاق</p>
                        <div className="text-xs space-y-1">
                            <div className="flex justify-between"><span>التاريخ:</span> <span className="font-bold">{formatDate(trip.departureDate, 'd MMM yyyy', locale)}</span></div>
                            <div className="flex justify-between"><span>المكان:</span> <span className="font-bold">{trip.meetingPoint}</span></div>
                        </div>
                    </div>

                    <div className="p-3 bg-background/50 rounded-lg border border-primary/20 space-y-2">
                        <p className="font-bold text-xs flex items-center gap-1 text-muted-foreground"><CreditCard className="h-4 w-4 text-primary" /> التفاصيل المالية</p>
                        <div className="space-y-1 text-xs">
                            <div className="flex justify-between"><span>السعر الإجمالي:</span> <span className="font-bold">{currentTotalPrice.toFixed(2)} {booking.currency}</span></div>
                            <div className="flex justify-between border-t border-dashed border-primary/20 mt-2 pt-2 text-primary font-black"><span>المبلغ المتبقي (للكابتن):</span> <span className="font-bold text-base">{remainingAmount.toFixed(2)} {booking.currency}</span></div>
                        </div>
                    </div>
                </CardContent>

                <CardFooter className="grid grid-cols-1 gap-3 pt-2 no-print">
                    {ticketState === 'scheduled' && (
                        <Button variant="destructive" className="w-full" onClick={() => onCancelBooking(trip, booking)}>
                            <Ban className="ml-2 h-4 w-4" /> إلغاء الحجز
                        </Button>
                    )}
                    {ticketState === 'active' && (
                        <Button className="w-full bg-green-600 hover:bg-green-700 text-white font-bold shadow-lg active:scale-95 transition-transform" onClick={() => travelerConfirmArrival(trip.id)} disabled={isConfirming}>
                            {isConfirming ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="ml-2 h-4 w-4" />}
                            وثّق الوصول (تحرير المسار)
                        </Button>
                    )}
                    {ticketState === 'archived' && booking.status === 'Completed' && (
                        <Button variant="secondary" className="w-full" onClick={() => onRateTrip(trip)}>
                            <Flag className="ml-2 h-4 w-4" /> تقييم الرحلة
                        </Button>
                    )}
                    {ticketState !== 'archived' && (
                        <div className="flex gap-2">
                            <Button variant="outline" className="w-full" onClick={onMessageCarrier}>
                                <MessageSquare className="ml-2 h-4 w-4" /> دردشة مع الناقل
                            </Button>
                            <Button variant="outline" className="w-full" onClick={onMessageGroup}>
                                <MessageSquare className="ml-2 h-4 w-4" /> جروب الرحلة
                            </Button>
                        </div>

                    )}
                </CardFooter>
            </Card>

            <QRDialog isOpen={isQROpen} onOpenChange={setIsQROpen} data={{ tripId: trip.id, bookingId: booking.id, passengerName: booking.passengersDetails?.[0]?.name || 'مسافر', seats: booking.seats, pickup: trip.meetingPoint || getCityName(trip.origin, locale) }} />
            <PrintableTicket isOpen={isPrintOpen} onOpenChange={setIsPrintOpen} trip={trip} booking={booking} carrier={carrierProfile || null} />
        </>
    );
};
