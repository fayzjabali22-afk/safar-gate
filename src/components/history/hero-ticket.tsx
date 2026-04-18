'use client';

/**
 * @component HeroTicket
 * @description THE REINFORCED SOVEREIGN TICKET (V22.0 - DIAMOND STERILIZED)
 * [SCR-087]: Fully translated to Arabic. Integrated FinancialLogic SSOT.
 * [PROTOCOL 16]: Dumb UI. Pure presentation of verified data.
 */

import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Lock, UserCheck, ShieldCheck, Clock, MapPin, Printer, QrCode, MessageSquare, Users } from 'lucide-react';
import { getCityName } from '@/lib/constants';
import { formatDate } from '@/lib/formatters';
import { useLocale, useTranslations } from 'next-intl';
import { cn, triggerHaptic } from '@/lib/utils';
import { useMemo } from 'react';
import { FinancialLogic } from '@/lib/financial-logic';

export const HeroTicket = ({ trip, booking, carrierProfile, onCancelBooking, onMessageCarrier, onMessageGroup }: any) => {
    const locale = useLocale();
    const t = useTranslations('heroTicket');
    
    // [SSOT]: Absolute Financial Accuracy from the central brain
    const depositPercentage = trip.depositPercentage || 20;
    const depositAmount = useMemo(() => 
        FinancialLogic.calculateDeposit(booking.totalPrice, depositPercentage), 
    [booking.totalPrice, depositPercentage]);
    
    const remainingAmount = useMemo(() => 
        FinancialLogic.calculateRemaining(booking.totalPrice, depositAmount), 
    [booking.totalPrice, depositAmount]);

    const isUnsealed = booking.status === 'Pending-Payment-Verification';

    return (
        <Card className={cn(
            "bg-card/40 backdrop-blur-2xl shadow-2xl mb-6 transition-all duration-700 relative overflow-hidden rounded-[3rem] border-2",
            isUnsealed ? "border-blue-500/30 border-dashed" : "border-primary/30"
        )}>
            {/* [SEAL OVERLAY]: Visible only if not verified by carrier */}
            {isUnsealed && (
                <div className="absolute inset-0 z-20 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center gap-6 animate-in fade-in duration-700">
                    <div className="bg-primary/20 p-6 rounded-full shadow-[0_0_50px_rgba(190,174,119,0.3)] border border-primary/30">
                        <Lock className="h-14 w-14 text-primary animate-pulse" />
                    </div>
                    <div className="space-y-2">
                        <h3 className="text-3xl font-black text-primary tracking-tighter uppercase italic">التذكرة قيد الختم</h3>
                        <p className="text-xs font-bold text-white/60 leading-relaxed max-w-[280px] mx-auto">
                            سيتم تفعيل التذكرة فور قيام الكابتن بختم استلام العربون يدوياً من غرفة عملياته.
                        </p>
                    </div>
                </div>
            )}

            <CardHeader className="bg-gradient-to-br from-blue-900/40 to-transparent p-6 border-b border-white/5">
                <div className="flex justify-between items-center">
                    <CardTitle className="text-3xl font-black tracking-tighter leading-none italic text-right">
                        {getCityName(trip.origin, locale)} 
                        <span className="text-primary/40 mx-2">◄</span> 
                        {getCityName(trip.destination, locale)}
                    </CardTitle>
                    <div className="flex gap-2">
                        <Button variant="outline" size="icon" className="rounded-xl h-10 w-10 bg-white/5" onClick={() => triggerHaptic('light')}><Printer className="h-4 w-4" /></Button>
                        <Button variant="outline" size="icon" className="rounded-xl h-10 w-10 bg-white/5" onClick={() => triggerHaptic('light')}><QrCode className="h-4 w-4" /></Button>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="p-6 space-y-6">
                {/* Carrier Node */}
                <div className="p-4 bg-background/50 rounded-2xl border border-primary/20 space-y-3 shadow-inner">
                    <p className="font-black text-[10px] uppercase tracking-widest text-primary flex items-center gap-2"><UserCheck className="h-4 w-4" /> الناقل المعتمد</p>
                    <div className="flex justify-between items-center">
                        <span className="text-xl font-black text-white">{carrierProfile?.officeName || carrierProfile?.firstName || trip.carrierName}</span>
                        {carrierProfile?.phoneNumber && <Badge className="bg-blue-600 font-mono text-white px-3 py-1 rounded-lg shadow-lg" dir="ltr">{carrierProfile.phoneNumber}</Badge>}
                    </div>
                </div>

                {/* Logistics Grid */}
                <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-white/5 rounded-2xl border border-white/5 shadow-sm">
                        <p className="text-[9px] font-black text-muted-foreground uppercase flex items-center gap-1 mb-1 tracking-widest"><Clock className="h-3 w-3 text-primary" /> موعد الإقلاع</p>
                        <p className="font-black text-xs text-white">{formatDate(trip.departureDate, 'EEEE, d MMM', locale)}</p>
                        <p className="font-mono text-[10px] text-primary/70">{formatDate(trip.departureDate, 'hh:mm a', locale)}</p>
                    </div>
                    <div className="p-4 bg-white/5 rounded-2xl border border-white/5 shadow-sm">
                        <p className="text-[9px] font-black text-muted-foreground uppercase flex items-center gap-1 mb-1 tracking-widest"><MapPin className="h-3 w-3 text-primary" /> نقطة التجمع</p>
                        <p className="font-black text-xs text-white truncate">{trip.meetingPoint || 'المحطة الرئيسية'}</p>
                        <p className="text-[8px] font-bold text-blue-400 underline cursor-pointer">فتح الخارطة ↗</p>
                    </div>
                </div>

                {/* Financial Reactor - SSOT ENFORCED */}
                <div className="p-6 bg-black/40 rounded-[2.5rem] border-2 border-dashed border-primary/20 text-center space-y-2 shadow-inner group hover:border-primary/40 transition-all">
                    <span className="text-[10px] font-black text-primary uppercase tracking-[0.3em]">المبلغ المتبقي للقائد (كاش)</span>
                    <p className="text-4xl font-black text-white font-mono tracking-tighter">
                        {FinancialLogic.formatCurrency(remainingAmount, booking.currency)}
                    </p>
                    <div className="flex items-center justify-center gap-2 opacity-60">
                        <p className="text-[9px] text-muted-foreground font-bold italic">
                            (الإجمالي {FinancialLogic.formatCurrency(booking.totalPrice, booking.currency)} - العربون {FinancialLogic.formatCurrency(depositAmount, booking.currency)})
                        </p>
                    </div>
                </div>
            </CardContent>

            <CardFooter className="p-6 pt-0 flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3 w-full">
                    <Button variant="outline" className="h-12 rounded-2xl font-black text-[10px] gap-2 border-primary/10 bg-primary/5 text-primary hover:bg-primary hover:text-black" onClick={onMessageCarrier}>
                        <MessageSquare className="h-4 w-4" /> مراسلة القائد
                    </Button>
                    <Button variant="outline" className="h-12 rounded-2xl font-black text-[10px] gap-2 border-blue-500/10 bg-blue-500/5 text-blue-400 hover:bg-blue-500 hover:text-white" onClick={onMessageGroup}>
                        <Users className="h-4 w-4" /> جروب الرحلة
                    </Button>
                </div>
                <Button variant="ghost" className="w-full h-10 text-[9px] font-black text-muted-foreground hover:text-destructive hover:bg-destructive/5 rounded-xl uppercase tracking-widest" onClick={() => onCancelBooking(trip, booking)}>
                    طلب إلغاء الحجز 🚫
                </Button>
            </CardFooter>
        </Card>
    );
};