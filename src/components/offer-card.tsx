'use client';

/**
 * @component OfferCard
 * @description THE REINFORCED SOVEREIGN OFFER (V22.0 - DIAMOND STERILIZED)
 * [SCR-087]: Fully translated to Arabic. Integrated FinancialLogic for SSOT math.
 * [PROTOCOL 16]: Logic segregation. Purely consumes data pulse.
 */

import type { Trip, UserProfile } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DollarSign, Star, Info, Car, Clock, CheckCircle2, Loader2, ShieldCheck, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn, triggerHaptic } from '@/lib/utils';
import { BookingSummarySheet } from './booking/booking-summary-sheet';
import { EmailConfirmDialog } from './booking/email-confirm-dialog';
import { useState, useMemo, useCallback } from 'react';
import { useFirestore } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useLocale, useTranslations } from 'next-intl';
import { EMAILJS_CONFIG } from '@/lib/emailjs';
import { FinancialLogic } from '@/lib/financial-logic';

interface OfferCardProps {
    offer: any;
    carrier: UserProfile;
    onAccept: () => void;
    isAccepting: boolean;
    trip: Trip;
}

export function OfferCard({ offer, carrier, trip, onAccept, isAccepting }: OfferCardProps) {
    if (!trip) return null;

    const firestore = useFirestore();
    const { toast } = useToast();
    const locale = useLocale();
    const t = useTranslations('offerCard');

    const [isBookingSheetOpen, setIsBookingSheetOpen] = useState(false);
    const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
    const [confirmedEmail, setConfirmedEmail] = useState('');
    const [isSendingEmail, setIsSendingEmail] = useState(false);

    // [SSOT]: Consolidated Financial Pulse - Zero math inside UI
    const depositAmount = useMemo(() => 
        FinancialLogic.calculateDeposit(offer.price, offer.depositPercentage || 10), 
    [offer.price, offer.depositPercentage]);

    const handleSheetConfirm = useCallback(() => {
        triggerHaptic('success');
        setIsBookingSheetOpen(false);
        setIsEmailDialogOpen(true);
    }, []);

    const handleEmailConfirmed = async (email: string) => {
        if (!firestore) return;

        setIsSendingEmail(true);
        triggerHaptic('light');
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        let tokenDocId: string | null = null;

        try {
            const tokenDoc = await addDoc(collection(firestore, 'booking_tokens'), {
                email,
                tripId: trip.id,
                carrierId: offer.carrierId,
                carrierTripId: offer.carrierTripId,
                price: offer.price,
                currency: offer.currency,
                seatCount: trip.passengers || 1,
                status: 'pending',
                createdAt: serverTimestamp(),
                expiresAt: new Date(Date.now() + 30 * 60 * 1000),
            });
            tokenDocId = tokenDoc.id;

            const confirmUrl = `${origin}/${locale}/confirm-booking?token=${tokenDocId}`;

            // Send Official Pulse via EmailJS
            const emailRes = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    service_id: EMAILJS_CONFIG.serviceId,
                    template_id: EMAILJS_CONFIG.templateId,
                    user_id: EMAILJS_CONFIG.userId,
                    template_params: {
                        to_email: email,
                        trip_origin: trip.origin || '--',
                        trip_destination: trip.destination || '--',
                        carrier_name: carrier.firstName || '--',
                        ticket_price: FinancialLogic.formatCurrency(offer.price, offer.currency),
                        deposit_percentage: `${offer.depositPercentage || 0}%`,
                        deposit_amount: FinancialLogic.formatCurrency(depositAmount, offer.currency),
                        total_due: FinancialLogic.formatCurrency(offer.price, offer.currency),
                        departure_time: trip.departureDate || '--',
                        meeting_point: trip.meetingPoint || '--',
                        confirm_url: confirmUrl,
                    },
                }),
            });

            if (!emailRes.ok) throw new Error(`Email Artery Rupture: ${emailRes.status}`);

            setConfirmedEmail(email);
            setIsEmailDialogOpen(false);
            toast({
                title: "تم إرسال رابط التوثيق! ✉️",
                description: `يرجى مراجعة بريدك: ${email}`,
            });

            onAccept();

        } catch (error: any) {
            console.error('[Offer Reactor] Email failure:', error);
            toast({ variant: 'destructive', title: 'فشل إرسال الرابط السيادي' });
        } finally {
            setIsSendingEmail(false);
        }
    };

    return (
        <div className={cn(
            "relative bg-card/60 backdrop-blur-xl border-2 rounded-[2.5rem] overflow-hidden shadow-2xl transition-all duration-500 h-full flex flex-col group",
            offer.isLowestPrice ? "border-emerald-500/30" : "border-primary/10"
        )}>
            {/* Visual Indicators */}
            <div className="absolute top-4 right-4 left-4 flex justify-between z-10">
                {offer.isLowestPrice && (
                    <Badge className="bg-emerald-600 text-white font-black text-[8px] uppercase tracking-widest gap-1 border-0 shadow-lg">
                        <DollarSign className="h-2.5 w-2.5" /> الأوفر سعراً
                    </Badge>
                )}
                {offer.isHighestRated && (
                    <Badge className="bg-amber-500 text-white font-black text-[8px] uppercase tracking-widest gap-1 border-0 shadow-lg ml-auto">
                        <Star className="h-2.5 w-2.5 fill-current" /> الموصى به
                    </Badge>
                )}
            </div>

            <div className="p-6 pt-12 flex-1 flex flex-col space-y-6">
                {/* Carrier Identity Node */}
                <div className="flex flex-col items-center text-center space-y-3">
                    <div className="relative">
                        <Avatar className="h-20 w-20 border-4 border-background shadow-2xl ring-1 ring-white/10 group-hover:scale-110 transition-transform duration-700">
                            <AvatarImage src={carrier.photoURL || "/default-avatar.png"} alt="Carrier" />
                            <AvatarFallback className="bg-primary/10 text-primary font-black italic">{carrier.firstName?.[0]}</AvatarFallback>
                        </Avatar>
                        {carrier.ratingStats?.tier === 'PLATINUM' && (
                            <div className="absolute -bottom-1 -right-1 bg-primary text-black p-1 rounded-full shadow-lg border-2 border-background">
                                <ShieldCheck className="h-4 w-4" />
                            </div>
                        )}
                    </div>
                    <div>
                        <h3 className="font-black text-xl text-white italic uppercase tracking-tighter leading-none">
                            {carrier.officeName || carrier.firstName}
                        </h3>
                        <div className="flex items-center justify-center gap-1.5 mt-1.5">
                            <div className="flex items-center gap-0.5 text-amber-500">
                                <Star className="h-3 w-3 fill-current" />
                                <span className="text-xs font-black">{carrier.ratingStats?.average?.toFixed(1) || 'جديد'}</span>
                            </div>
                            <span className="text-[10px] text-muted-foreground font-bold tracking-widest">({carrier.ratingStats?.count || 0} تقييم)</span>
                        </div>
                    </div>
                </div>

                {/* Financial Pulse */}
                <div className="flex flex-col items-center justify-center py-4 bg-white/5 rounded-3xl border border-white/5 shadow-inner">
                    <div className="flex items-baseline gap-1">
                        <span className="text-5xl font-black text-primary tracking-tighter">{offer.price}</span>
                        <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{offer.currency}</span>
                    </div>
                    <p className="text-[8px] font-black text-primary/40 uppercase tracking-[0.4em] mt-1">القيمة الإجمالية للرحلة</p>
                </div>

                {/* Specs Grid */}
                <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col items-center gap-1 p-3 bg-muted/20 rounded-2xl border border-white/5">
                        <Car className="h-4 w-4 text-primary opacity-60" />
                        <span className="text-[9px] font-black text-foreground truncate w-full text-center">{offer.vehicleType}</span>
                    </div>
                    <div className="flex flex-col items-center gap-1 p-3 bg-muted/20 rounded-2xl border border-white/5">
                        <Clock className="h-4 w-4 text-primary opacity-60" />
                        <span className="text-[9px] font-black text-foreground">{offer.estimatedDurationHours} ساعات عبور</span>
                    </div>
                </div>

                {/* Carrier Terms */}
                <div className="space-y-2">
                    <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-1">
                        <Info className="h-3 w-3 text-primary" /> شروط وملاحظات الكابتن
                    </p>
                    <div className="p-4 bg-black/40 rounded-2xl border border-dashed border-primary/20 text-[10px] font-bold leading-relaxed text-slate-300 max-h-24 overflow-y-auto no-scrollbar">
                        {offer.notes || offer.conditions || 'لا توجد شروط إضافية معلنة لهذا العرض.'}
                    </div>
                </div>
            </div>

            {/* Accept Button Reactor */}
            <div className="p-6 bg-muted/10 border-t border-white/5 mt-auto">
                <Button
                    className="w-full h-16 bg-primary text-black hover:bg-primary/90 gap-3 font-black text-xl rounded-3xl shadow-xl hover:scale-[1.02] active:scale-95 transition-all"
                    onClick={() => setIsBookingSheetOpen(true)}
                    disabled={isAccepting || isSendingEmail}
                >
                    {isAccepting || isSendingEmail
                        ? <Loader2 className="h-7 w-7 animate-spin" />
                        : <><Zap className="h-7 w-7" /> قبول العرض والتحويل</>
                    }
                </Button>
            </div>

            {/* Sheets & Dialogs */}
            <BookingSummarySheet
                isOpen={isBookingSheetOpen}
                onClose={() => setIsBookingSheetOpen(false)}
                onConfirm={handleSheetConfirm}
                trip={trip}
                countryCode={trip?.currency === 'IQD' ? 'IQ' : 'JO'}
            />

            {isEmailDialogOpen && (
                <EmailConfirmDialog
                    isOpen={isEmailDialogOpen}
                    onClose={() => setIsEmailDialogOpen(false)}
                    onConfirm={handleEmailConfirmed}
                    trip={trip}
                />
            )}
        </div>
    );
}