'use client';

import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
    UserCheck, MapPin, MessageSquare, ShieldCheck, CheckCircle2, 
    QrCode, Printer, FileText, RefreshCw, Ban, Clock, Loader2, Users,
    FileDigit, Lock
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
    scheduled: { card: "border-primary/30", header: "from-blue-600/20 to-blue-900/40", badge: "bg-primary", badgeText: "تذكرة صالحة للعبور" },
    active: { card: "border-green-500/40 ring-4 ring-green-500/10", header: "from-green-600/30 to-green-900/50", badge: "bg-green-500 animate-pulse", badgeText: "الرحلة جارية الآن 🚌" },
    archived: { card: "border-white/5 grayscale opacity-80", header: "from-slate-800 to-slate-950", badge: "bg-muted-foreground", badgeText: "أرشيف الرحلات" },
    pending_verification: { card: "border-blue-400/30 border-dashed", header: "from-blue-600/20 to-blue-950/40", badge: "bg-blue-500 animate-pulse", badgeText: "قيد الختم الجنائي" }
};

/**
 * @component HeroTicket
 * @description THE SUPREME SOVEREIGN TICKET (V20.0 - LUXURY RECONSTRUCTION)
 * High-contrast luxury design with glassmorphism and radiant gold accents.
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
            <Card className={cn(
                "bg-card/40 backdrop-blur-2xl shadow-[0_20px_80px_rgba(0,0,0,0.6)] mb-6 transition-all duration-700 relative overflow-hidden rounded-[3rem] border-2", 
                currentStyle.card
            )}>
                
                {/* Status Overlays */}
                {isUnsealed && (
                    <div className="absolute inset-0 z-20 bg-black/60 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center gap-6 animate-in fade-in duration-700 pointer-events-none">
                        <div className="bg-primary/20 p-6 rounded-full shadow-[0_0_50px_rgba(190,174,119,0.3)] border border-primary/30">
                            <Lock className="h-14 w-14 text-primary animate-pulse" />
                        </div>
                        <div className="space-y-2">
                            <h3 className="text-3xl font-black text-primary tracking-tighter uppercase italic">التذكرة قيد الختم</h3>
                            <p className="text-xs font-bold text-white/60 leading-relaxed max-w-[280px] mx-auto">
                                أيها القائد، تذكرتك لن تُشمع كـ "صالحة للعبور" إلا بعد أن يقوم الكابتن بختمها يدوياً فور استلام العربون.
                            </p>
                        </div>
                        <Badge variant="outline" className="bg-white/5 text-white border-white/10 font-mono text-[10px] px-6 py-1.5 uppercase tracking-widest">
                            Pending Sovereign Seal
                        </Badge>
                    </div>
                )}

                {/* Print/QR Controls */}
                <div className="absolute top-6 left-6 z-10 flex gap-3 no-print" dir="ltr">
                    <Button 
                        variant="outline" 
                        size="icon" 
                        disabled={isUnsealed}
                        className="rounded-2xl h-12 w-12 bg-white/5 hover:bg-primary hover:text-black border-white/10 transition-all shadow-xl backdrop-blur-xl disabled:opacity-20" 
                        onClick={() => setIsPrintOpen(true)}
                    >
                        <Printer className="h-5 w-5" />
                    </Button>
                    <Button 
                        variant="outline" 
                        size="icon" 
                        disabled={isUnsealed}
                        className="rounded-2xl h-12 w-12 bg-white/5 hover:bg-primary hover:text-black border-white/10 transition-all shadow-xl backdrop-blur-xl disabled:opacity-20" 
                        onClick={() => setIsQROpen(true)}
                    >
                        <QrCode className="h-5 w-5" />
                    </Button>
                </div>

                {/* Header: Route & Status */}
                <CardHeader className={cn("text-white transition-colors duration-700 p-8 pt-10 border-b border-white/5", currentStyle.header)}>
                    <div className="flex flex-col gap-4">
                        <div className="flex items-center gap-2">
                            <Badge className={cn("w-fit shadow-2xl border-0 font-black px-4 py-1 rounded-full uppercase tracking-tighter", currentStyle.badge)}>
                                {booking.status === 'Cancelled' ? 'ملغاة نهائياً' : currentStyle.badgeText}
                            </Badge>
                            {isTransferred && (
                                <Badge variant="outline" className="bg-amber-500/20 text-amber-200 border-amber-500/30 font-black gap-1.5 px-3 h-7">
                                    <RefreshCw className="h-3 w-3 animate-spin-slow" /> منقولة سيادياً
                                </Badge>
                            )}
                        </div>
                        <CardTitle className="text-3xl font-black tracking-tighter leading-none flex items-center gap-4 flex-wrap">
                            {getCityName(displayTrip.origin, locale)} 
                            <span className="text-white/30 font-light text-2xl">◄</span> 
                            {getCityName(displayTrip.destination, locale)}
                        </CardTitle>
                    </div>
                </CardHeader>

                <CardContent className="space-y-8 text-sm p-8">
                    {/* Passenger List */}
                    <div className="space-y-2">
                        <p className="text-[10px] font-black text-primary uppercase tracking-[0.3em] mb-3">ركاب المهمة المعتمدون</p>
                        <div className="grid grid-cols-1 gap-3">
                            {booking.passengersDetails?.map((pax, idx) => (
                                <div key={idx} className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-2xl shadow-inner group hover:border-primary/30 transition-colors">
                                    <span className="font-black text-base">{pax.name}</span>
                                    <Badge variant="outline" className="font-mono text-[10px] gap-2 px-4 bg-black/40 border-white/10 text-primary">
                                        <FileText className="h-3 w-3 opacity-40" />
                                        {pax.documentNumber}
                                    </Badge>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Carrier Info Artery */}
                    <div className="p-6 bg-primary/5 rounded-[2.5rem] border border-primary/20 space-y-4 relative overflow-hidden group">
                        <div className="absolute -right-4 -bottom-4 opacity-5 pointer-events-none group-hover:scale-110 transition-transform duration-700">
                            <UserCheck className="h-24 w-24" />
                        </div>
                        <p className="font-black text-[10px] uppercase tracking-[0.3em] text-primary flex items-center gap-2"><UserCheck className="h-4 w-4" /> القائد المسؤول</p>
                        <div className="space-y-3">
                            <div className="flex justify-between items-end border-b border-white/5 pb-3">
                                <span className="text-[9px] font-bold text-muted-foreground uppercase">الاسم الرباعي:</span>
                                <span className={cn("font-black text-2xl tracking-tighter", isTransferred ? "text-amber-400" : "text-white")}>{displayCarrierName}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-[9px] font-bold text-muted-foreground uppercase">الاتصال الميداني:</span>
                                {carrierProfile?.phoneNumber ? (
                                    <a href={`tel:${carrierProfile.phoneNumber}`} className="font-mono font-black text-primary hover:text-white transition-colors ltr text-lg">{carrierProfile.phoneNumber}</a>
                                ) : <span className="text-xs font-bold italic opacity-30">عبر المشفر فقط</span>}
                            </div>
                        </div>
                    </div>

                    {/* Trip Pulse Data */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-5 bg-white/5 rounded-[2rem] border border-white/10 space-y-1 shadow-inner">
                            <p className="text-[9px] font-black text-muted-foreground uppercase flex items-center gap-1 tracking-widest"><Clock className="h-3 w-3" /> الموعد السيادي</p>
                            <p className="font-black text-sm">{formatDate(displayTrip.departureDate, 'd MMM yyyy', locale)}</p>
                        </div>
                        <div className="p-5 bg-white/5 rounded-[2rem] border border-white/10 space-y-1 shadow-inner">
                            <p className="text-[9px] font-black text-muted-foreground uppercase flex items-center gap-1 tracking-widest"><MapPin className="h-3 w-3" /> نقطة العبور</p>
                            <p className="font-black text-sm truncate">{displayTrip.meetingPoint || 'المحطة المركزية'}</p>
                        </div>
                    </div>

                    {/* Financial Matrix Section */}
                    <div className="p-6 bg-black/40 rounded-[2.5rem] border-2 border-dashed border-primary/20 space-y-6 shadow-2xl relative overflow-hidden">
                        <div className="flex justify-between items-center">
                            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">الميزانية الكلية للعبور:</span>
                            <span className="font-black text-2xl text-white tracking-tighter">{currentTotalPrice.toFixed(2)} {booking.currency}</span>
                        </div>
                        
                        <div className="p-4 bg-primary/10 rounded-3xl border border-primary/20 space-y-3">
                            <div className="flex justify-between items-center text-xs">
                                <span className={cn("font-black flex items-center gap-2", isUnsealed ? "text-blue-400" : "text-emerald-500")}>
                                    {isUnsealed ? <Clock className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />} 
                                    {isUnsealed ? "بانتظار مصادقة القائد:" : "تم حجز العربون رسمياً:"}
                                </span>
                                <span className={cn("font-black text-lg", isUnsealed ? "text-blue-400" : "text-emerald-500")}>
                                    -{depositAmount.toFixed(2)} {booking.currency}
                                </span>
                            </div>
                            <div className="flex justify-between items-center pt-2 border-t border-white/10">
                                <span className="text-[9px] font-black text-muted-foreground flex items-center gap-2 uppercase tracking-widest">
                                    <FileDigit className="h-4 w-4 opacity-40" /> بصمة السند الموحد:
                                </span>
                                <span className="font-mono text-xs font-black text-primary tracking-widest bg-black px-3 py-1 rounded-lg">{booking.depositVoucherId || 'UNSEALED'}</span>
                            </div>
                        </div>

                        <div className="flex justify-between items-center pt-4 border-t-2 border-primary/30">
                            <div className="flex flex-col gap-1">
                                <span className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">المتبقي للقائد نقداً:</span>
                                <span className="text-[8px] text-muted-foreground font-black italic">يُسلم يدوياً عند نقطة الالتقاء</span>
                            </div>
                            <Badge className="text-3xl font-black bg-primary text-black px-8 py-3 h-auto shadow-[0_0_40px_rgba(190,174,119,0.4)] rounded-2xl ring-4 ring-primary/10 animate-in zoom-in duration-1000">
                                {remainingAmount.toFixed(2)} {booking.currency}
                            </Badge>
                        </div>
                    </div>
                </CardContent>

                {/* Tactical Actions */}
                <CardFooter className="grid grid-cols-1 gap-4 pt-4 pb-10 px-8 no-print">
                    {(ticketState === 'scheduled' || ticketState === 'pending_verification') && (
                        <Button variant="destructive" className="w-full h-14 rounded-2xl font-black text-sm uppercase tracking-widest gap-2 shadow-2xl transition-all active:scale-95 border-2 border-destructive/20" onClick={() => onCancelBooking(displayTrip, booking)}>
                            <Ban className="h-5 w-5" /> إلغاء حجز المسار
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
                                className="w-full h-16 bg-green-600 hover:bg-green-700 text-white font-black text-xl rounded-3xl shadow-[0_15px_50px_rgba(22,163,74,0.4)] active:scale-95 transition-all gap-3" 
                                onClick={() => executeConfirm(displayTrip.id)}
                                disabled={atomicState === 'executing'}
                            >
                                {atomicState === 'executing' ? <Loader2 className="h-6 w-6 animate-spin" /> : <CheckCircle2 className="h-6 w-6" />}
                                أكدت الوصول والمغادرة ✅
                            </Button>
                        </ResilienceShield>
                    )}

                    {ticketState !== 'archived' && (
                        <div className="grid grid-cols-2 gap-3">
                            <Button variant="outline" className="h-14 rounded-2xl font-black text-xs uppercase tracking-tighter gap-2 bg-white/5 border-primary/20 hover:bg-primary/10 transition-all" onClick={onMessageCarrier}>
                                <MessageSquare className="h-4 w-4 text-primary" /> دردشة القائد
                            </Button>
                            <Button variant="outline" className="h-14 rounded-2xl font-black text-xs uppercase tracking-tighter gap-2 bg-white/5 border-blue-500/20 hover:bg-blue-500/10 transition-all" onClick={onMessageGroup}>
                                <Users className="h-4 w-4 text-blue-400" /> مجموعة الرحلة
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
                    passengerName: booking.passengersDetails?.[0]?.name || 'مسافر سيادي', 
                    seats: booking.seats, 
                    pickup: displayTrip.meetingPoint || getCityName(displayTrip.origin, locale) 
                }} 
            />
            <PrintableTicket isOpen={isPrintOpen} onOpenChange={setIsPrintOpen} trip={displayTrip} booking={booking} carrier={carrierProfile || null} />
        </>
    );
};
