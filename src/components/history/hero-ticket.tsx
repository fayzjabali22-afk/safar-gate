
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
    UserCheck, MapPin, MessageSquare, ShieldCheck, CheckCircle2, 
    QrCode, Printer, FileText, RefreshCw, Ban, Clock, Loader2, Users,
    Banknote, FileDigit, AlertTriangle, Lock
} from 'lucide-react';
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
import { useLiveTripReactor } from '@/hooks/use-live-trip-reactor';
import { useAtomicAction } from '@/hooks/use-atomic-action';
import { ResilienceShield } from '@/components/ticket/resilience-shield';

interface HeroTicketProps {
    trip: Trip;
    booking: Booking;
    carrierProfile?: UserProfile | null;
    onRateTrip: (trip: Trip) => void;
    onCancelBooking: (trip: Trip, booking: Booking) => void;
    onMessageCarrier: () => void;
    onMessageGroup: () => void;
}

type TicketState = 'scheduled' | 'active' | 'archived' | 'pending_verification';

const STATE_STYLES = {
    scheduled: { card: "border-primary", header: "from-blue-600 to-blue-800", badge: "bg-primary", badgeText: "تذكرة مؤكدة" },
    active: { card: "border-green-500 ring-1 ring-green-500/50", header: "from-green-600 to-green-800", badge: "bg-green-500 animate-pulse", badgeText: "الرحلة جارية الآن 🚌" },
    archived: { card: "border-muted-foreground/30 grayscale opacity-90", header: "from-slate-700 to-slate-900", badge: "bg-muted-foreground", badgeText: "مكتملة" },
    pending_verification: { card: "border-blue-400 border-dashed", header: "from-blue-400 to-blue-600", badge: "bg-blue-500 animate-pulse", badgeText: "قيد الختم والتحقق" }
};

/**
 * @component HeroTicket
 * @description THE REINFORCED SOVEREIGN TICKET (V19.0 - FAST TRACK)
 * [SCR-062]: Added Pending Verification Overlay and Seal Status.
 */
export const HeroTicket = ({ trip: initialTrip, booking, carrierProfile, onRateTrip, onCancelBooking, onMessageCarrier, onMessageGroup }: HeroTicketProps) => {
    const locale = useLocale();
    const { travelerConfirmArrival } = useTripActions();
    const [ticketState, setTicketState] = useState<TicketState>('scheduled');
    const [isQROpen, setIsQROpen] = useState(false);
    const [isPrintOpen, setIsPrintOpen] = useState(false);

    const { trip: liveTrip } = useLiveTripReactor(initialTrip?.id);
    const displayTrip = liveTrip || initialTrip;

    const { state: atomicState, execute: executeConfirm, retry: retryConfirm, traceId } = useAtomicAction(
        async (tId: string) => travelerConfirmArrival(tId)
    );

    useEffect(() => {
        const departureDate = new Date(displayTrip.departureDate);
        if (booking.status === 'Pending-Payment-Verification') {
            setTicketState('pending_verification');
        } else if (booking.status === 'Completed' || booking.status === 'Cancelled' || displayTrip.status === 'Completed' || displayTrip.status === 'Cancelled') {
            setTicketState('archived');
        } else if (isPast(departureDate)) {
            setTicketState('active');
        } else {
            setTicketState('scheduled');
        }
    }, [displayTrip.departureDate, displayTrip.status, booking.status]);

    const displayCarrierName = carrierProfile?.firstName || displayTrip.carrierName;
    const isTransferred = displayTrip.transferStatus === 'Transferred' || !!displayTrip.originalCarrierId;
    const isUnsealed = booking.status === 'Pending-Payment-Verification';

    const currentTotalPrice = booking.totalPrice;
    const depositAmount = useMemo(() => FinancialLogic.calculateDeposit(currentTotalPrice, displayTrip.depositPercentage), [currentTotalPrice, displayTrip.depositPercentage]);
    const remainingAmount = useMemo(() => FinancialLogic.calculateRemaining(currentTotalPrice, depositAmount), [currentTotalPrice, displayTrip.depositPercentage]);

    const currentStyle = STATE_STYLES[ticketState];

    return (
        <>
            <Card className={cn("bg-gradient-to-br shadow-lg mb-6 transition-all duration-700 relative overflow-hidden rounded-[2.5rem]", currentStyle.card)}>
                
                {/* [SCR-062] UNSEALED OVERLAY: Visual barrier for pending verification */}
                {isUnsealed && (
                    <div className="absolute inset-0 z-20 bg-blue-950/40 backdrop-blur-[2px] flex flex-col items-center justify-center p-8 text-center gap-4 animate-in fade-in duration-500 pointer-events-none">
                        <div className="bg-blue-500 p-4 rounded-full shadow-[0_0_30px_rgba(59,130,246,0.5)]">
                            <Lock className="h-10 w-10 text-white animate-bounce" />
                        </div>
                        <div className="space-y-1">
                            <h3 className="text-2xl font-black text-white tracking-tighter uppercase italic">التذكرة قيد الختم</h3>
                            <p className="text-xs font-bold text-blue-100/80 leading-relaxed px-4">
                                أيها المسافر، تذكرتك لن تظهر للكابتن كـ "صالحة للعبور" إلا بعد أن يقوم بختمها يدوياً فور استلام العربون.
                            </p>
                        </div>
                        <Badge variant="outline" className="bg-white/10 text-white border-white/20 font-mono text-[10px] px-4 py-1">
                            WAITING FOR CARRIER SEAL
                        </Badge>
                    </div>
                )}

                <div className="absolute top-4 left-4 z-10 flex gap-2 no-print">
                    <Button 
                        variant="outline" 
                        size="icon" 
                        disabled={isUnsealed}
                        className="rounded-full h-10 w-10 bg-white/10 hover:bg-white/30 border-white/20 text-white backdrop-blur-md disabled:opacity-30" 
                        onClick={() => setIsPrintOpen(true)}
                    >
                        <Printer className="h-5 w-5" />
                    </Button>
                    <Button 
                        variant="outline" 
                        size="icon" 
                        disabled={isUnsealed}
                        className="rounded-full h-10 w-10 bg-white/10 hover:bg-white/30 border-white/20 text-white backdrop-blur-md disabled:opacity-30" 
                        onClick={() => setIsQROpen(true)}
                    >
                        <QrCode className="h-5 w-5" />
                    </Button>
                </div>

                <CardHeader className={cn("text-white transition-colors duration-700 p-6", currentStyle.header)}>
                    <div className="flex items-center gap-2">
                        <Badge variant="default" className={cn("w-fit shadow-sm border-0", currentStyle.badge)}>
                            {booking.status === 'Cancelled' ? 'ملغاة' : currentStyle.badgeText}
                        </Badge>
                        {isTransferred && (
                            <Badge variant="outline" className="bg-amber-500/20 text-amber-200 border-amber-500/30 font-black gap-1.5 px-3 h-6">
                                <RefreshCw className="h-3 w-3 animate-spin-slow" /> تم نقل المسؤولية
                            </Badge>
                        )}
                    </div>
                    <CardTitle className="pt-2 text-xl">{getCityName(displayTrip.origin, locale)} <span className="text-white/70 mx-1">◄</span> {getCityName(displayTrip.destination, locale)}</CardTitle>
                </CardHeader>

                <CardContent className="space-y-4 text-sm pt-6 px-6">
                    <div className="grid grid-cols-1 gap-2">
                        {booking.passengersDetails?.map((pax, idx) => (
                            <div key={idx} className="flex items-center justify-between p-3 bg-primary/5 border border-primary/10 rounded-2xl">
                                <span className="font-bold">{pax.name}</span>
                                <Badge variant="outline" className="font-mono text-[10px] gap-1 px-3 bg-white/50">
                                    <FileText className="h-3 w-3 opacity-40" />
                                    {pax.documentNumber}
                                </Badge>
                            </div>
                        ))}
                    </div>

                    <div className="p-4 bg-background/50 rounded-2xl border border-primary/20 space-y-3 shadow-inner">
                        <p className="font-black text-[10px] uppercase tracking-widest flex items-center gap-2 text-muted-foreground"><UserCheck className="h-4 w-4 text-primary" /> تفاصيل الناقل المعتمد</p>
                        <div className="space-y-2">
                            <div className="flex justify-between items-center text-xs border-b border-dashed border-primary/10 pb-2">
                                <span className="opacity-60 uppercase font-bold text-[9px]">الاسم:</span>
                                <span className={cn("font-black text-lg", isTransferred ? "text-amber-400" : "text-primary")}>{displayCarrierName}</span>
                            </div>
                            <div className="flex justify-between items-center text-xs">
                                <span className="opacity-60 uppercase font-bold text-[9px]">رقم التواصل:</span>
                                {carrierProfile?.phoneNumber ? (
                                    <a href={`tel:${carrierProfile.phoneNumber}`} className="font-black hover:underline ltr text-blue-400 bg-blue-500/10 px-2 py-1 rounded-lg border border-blue-500/20">{carrierProfile.phoneNumber}</a>
                                ) : <span className="font-bold italic opacity-40">عبر الدردشة فقط</span>}
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 bg-background/50 rounded-2xl border border-primary/20 space-y-1 shadow-sm">
                            <p className="text-[9px] font-black text-muted-foreground uppercase flex items-center gap-1"><Clock className="h-3 w-3" /> الموعد</p>
                            <p className="font-bold text-xs">{formatDate(displayTrip.departureDate, 'd MMM yyyy', locale)}</p>
                        </div>
                        <div className="p-3 bg-background/50 rounded-2xl border border-primary/20 space-y-1 shadow-sm">
                            <p className="text-[9px] font-black text-muted-foreground uppercase flex items-center gap-1"><MapPin className="h-3 w-3" /> المحطة</p>
                            <p className="font-bold text-xs truncate">{displayTrip.meetingPoint || 'المحطة الرئيسية'}</p>
                        </div>
                    </div>

                    <div className="p-5 bg-primary/5 rounded-3xl border-2 border-dashed border-primary/30 space-y-4 shadow-inner">
                        <div className="flex justify-between items-center">
                            <span className="text-xs font-bold opacity-60">السعر الكلي ({booking.seats} مقاعد):</span>
                            <span className="font-black text-base">{currentTotalPrice.toFixed(2)} {booking.currency}</span>
                        </div>
                        
                        <div className="p-3 bg-background/80 rounded-2xl border border-primary/10 space-y-2">
                            <div className="flex justify-between items-center text-xs">
                                <span className={cn("font-black flex items-center gap-1", isUnsealed ? "text-blue-500" : "text-emerald-600")}>
                                    {isUnsealed ? <Clock className="h-3 w-3 animate-spin" /> : <ShieldCheck className="h-3 w-3" />} 
                                    {isUnsealed ? "بانتظار ختم القائد:" : "تم دفع العربون:"}
                                </span>
                                <span className={cn("font-black", isUnsealed ? "text-blue-500" : "text-emerald-600")}>
                                    -{depositAmount.toFixed(2)} {booking.currency}
                                </span>
                            </div>
                            <div className="flex justify-between items-center pt-1 border-t border-primary/5">
                                <span className="text-[9px] font-bold text-muted-foreground flex items-center gap-1">
                                    <FileDigit className="h-3 w-3" /> رقم سند الدفع الموحد:
                                </span>
                                <span className="font-mono text-[10px] font-black text-primary">{booking.depositVoucherId || '---'}</span>
                            </div>
                        </div>

                        <div className="flex justify-between items-center pt-2 border-t-2 border-primary/20">
                            <div className="flex flex-col">
                                <span className="text-[9px] font-black text-primary uppercase tracking-tighter">المتبقي للقائد نقداً:</span>
                                <span className="text-[8px] text-muted-foreground font-bold italic">يُدفع عند الالتقاء</span>
                            </div>
                            <Badge className="text-2xl font-black bg-primary text-black px-5 py-1.5 h-auto shadow-xl ring-4 ring-primary/10">
                                {remainingAmount.toFixed(2)} {booking.currency}
                            </Badge>
                        </div>
                    </div>
                </CardContent>

                <CardFooter className="grid grid-cols-1 gap-3 pt-2 pb-8 px-6 no-print">
                    {(ticketState === 'scheduled' || ticketState === 'pending_verification') && (
                        <Button variant="destructive" className="w-full h-12 rounded-2xl font-black gap-2 shadow-lg" onClick={() => onCancelBooking(displayTrip, booking)}>
                            <Ban className="h-4 w-4" /> إلغاء الحجز
                        </Button>
                    )}
                    
                    {ticketState === 'active' && (
                        <ResilienceShield 
                            state={atomicState} 
                            onRetry={retryConfirm} 
                            onConvertToCash={() => {}} 
                            traceId={traceId}
                        >
                            <Button 
                                className="w-full h-14 bg-green-600 hover:bg-green-700 text-white font-black rounded-2xl shadow-xl active:scale-95 transition-all" 
                                onClick={() => executeConfirm(displayTrip.id)}
                                disabled={atomicState === 'executing'}
                            >
                                {atomicState === 'executing' ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />}
                                أكدت الوصول (تحرير المسار)
                            </Button>
                        </ResilienceShield>
                    )}

                    {ticketState !== 'archived' && (
                        <div className="grid grid-cols-2 gap-2">
                            <Button variant="outline" className="h-12 rounded-2xl font-bold gap-2 bg-muted/20 border-primary/10" onClick={onMessageCarrier}>
                                <MessageSquare className="h-4 w-4 text-primary" /> دردشة الناقل
                            </Button>
                            <Button variant="outline" className="h-12 rounded-2xl font-bold gap-2 bg-muted/20 border-primary/10" onClick={onMessageGroup}>
                                <Users className="h-4 w-4 text-blue-500" /> جروب الرحلة
                            </Button>
                        </div>
                    )}
                </CardFooter>
            </Card>

            <QRDialog 
                isOpen={isQROpen} 
                onOpenChange={setIsQROpen} 
                data={{ 
                    tripId: displayTrip.id, 
                    bookingId: booking.id, 
                    passengerName: booking.passengersDetails?.[0]?.name || 'مسافر', 
                    seats: booking.seats, 
                    pickup: displayTrip.meetingPoint || getCityName(displayTrip.origin, locale) 
                }} 
            />
            <PrintableTicket isOpen={isPrintOpen} onOpenChange={setIsPrintOpen} trip={displayTrip} booking={booking} carrier={carrierProfile || null} />
        </>
    );
};
