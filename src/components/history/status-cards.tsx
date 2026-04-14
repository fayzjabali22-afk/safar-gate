'use client';

import { useMemo } from 'react';
import { useRouter } from '@/i18n/routing';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
    CreditCard, Hourglass, Radar, RefreshCcw, 
    XCircle, Search, ShieldCheck, FileDigit, Info, Clipboard, 
    ArrowRightCircle, Banknote, Landmark, Wallet as WalletIcon,
    AlertTriangle, Zap
} from 'lucide-react';
import type { Trip, Booking, UserProfile, PaymentWallet } from '@/lib/data';
import { getCityName, SOVEREIGN_GEO_REGISTRY as CITIES } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { useLocale } from 'next-intl';
import { cn, triggerHaptic } from '@/lib/utils';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

/**
 * @component PendingPaymentCard
 * @description THE REINFORCED SOVEREIGN PAYMENT HUB (V4.0 - LUXURY EDITION)
 * [SCR-066]: Radiant design with high contrast for financial actions.
 */
export const PendingPaymentCard = ({ booking, onClick }: { booking: Booking, trip?: Trip | null, onClick: () => void }) => {
    const locale = useLocale();
    const { toast } = useToast();

    const paymentWallets = booking.paymentSnapshot || [];

    const handleCopy = (e: React.MouseEvent, text: string) => {
        e.stopPropagation();
        navigator.clipboard.writeText(text);
        toast({ title: 'تم نسخ رقم الحساب/الهاتف ✅' });
        triggerHaptic('success');
    };

    return (
        <Card className="border-orange-500/40 border-2 bg-gradient-to-br from-orange-500/10 to-transparent cursor-pointer hover:border-orange-500/60 mb-6 rounded-[2.5rem] overflow-hidden shadow-[0_20px_50px_rgba(249,115,22,0.15)] animate-in zoom-in duration-700" onClick={() => { triggerHaptic('light'); onClick(); }}>
            <CardHeader className="bg-orange-500/10 p-6 border-b border-orange-500/10">
                <div className="flex justify-between items-center">
                    <div className="space-y-1">
                        <CardTitle className="text-2xl font-black text-orange-500 italic uppercase tracking-tighter">إجراء مالي عاجل</CardTitle>
                        <CardDescription className="text-[10px] font-black text-orange-400/60 uppercase tracking-[0.2em]">Action Required: Deposit Security</CardDescription>
                    </div>
                    <div className="bg-orange-500/20 p-3 rounded-2xl border border-orange-500/30 animate-pulse">
                        <CreditCard className="h-6 w-6 text-orange-500" />
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
                
                <div className="space-y-4">
                    <p className="text-[10px] font-black text-orange-400 uppercase tracking-widest px-1">قنوات التحويل المعتمدة للقائد:</p>
                    <div className="grid grid-cols-1 gap-3">
                        {paymentWallets.length > 0 ? paymentWallets.map((w: PaymentWallet) => (
                            <div key={w.id} className="flex items-center justify-between p-4 bg-black/40 rounded-3xl border border-orange-500/10 shadow-inner group hover:border-orange-500/30 transition-all">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 bg-orange-500/5 rounded-2xl border border-orange-500/10 group-hover:bg-orange-500/20 transition-colors">
                                        {w.type === 'bank' ? <Landmark className="h-5 w-5 text-orange-500" /> : w.type === 'card' ? <CreditCard className="h-5 w-5 text-orange-500" /> : <WalletIcon className="h-5 w-5 text-orange-500" />}
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] font-black text-orange-300 uppercase tracking-tight">{w.provider}</p>
                                        <p className="text-lg font-mono font-black text-white leading-none mt-1">{w.accountNumber}</p>
                                        <p className="text-[9px] font-bold text-orange-200/40 mt-1">باسم: {w.holderName}</p>
                                    </div>
                                </div>
                                <Button 
                                    size="icon" 
                                    variant="ghost" 
                                    className="h-10 w-10 text-orange-500 hover:bg-orange-500 hover:text-black rounded-xl transition-all"
                                    onClick={(e) => handleCopy(e, w.accountNumber)}
                                >
                                    <Clipboard className="h-5 w-5" />
                                </Button>
                            </div>
                        )) : (
                            <div className="p-8 border-2 border-dashed border-orange-500/20 rounded-[2rem] text-center bg-orange-500/5">
                                <p className="text-xs font-bold text-orange-400 italic">الناقل يطلب التنسيق اليدوي للدفع.</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="bg-orange-500/5 p-4 rounded-3xl border border-dashed border-orange-500/20">
                    <p className="text-[10px] text-orange-200/60 font-bold text-center leading-relaxed italic">
                        أكمل عملية التحويل لإحدى القنوات أعلاه، ثم وثّق إقرارك لتفعيل تذكرتك الذكية فوراً.
                    </p>
                </div>

                <Button className="w-full h-16 bg-orange-600 hover:bg-orange-700 text-white font-black text-xl rounded-3xl shadow-[0_15px_40px_rgba(249,115,22,0.3)] gap-3 active:scale-95 transition-all">
                    <Zap className="h-6 w-6" /> أكملتُ التحويل، وثّق حجزك
                </Button>
            </CardContent>
        </Card>
    );
};

export const PendingVerificationCard = ({ booking }: { booking: Booking, trip?: Trip | null }) => {
    return (
        <Card className="border-blue-500/40 border-2 bg-gradient-to-br from-blue-500/10 to-transparent mb-6 animate-in slide-in-from-top-10 duration-1000 rounded-[3rem] overflow-hidden shadow-2xl relative">
            <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
                <ShieldCheck className="h-32 w-32 text-blue-400" />
            </div>
            <CardContent className="p-8 space-y-6 text-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="bg-blue-500/20 p-5 rounded-full border border-blue-500/30 shadow-[0_0_40px_rgba(59,130,246,0.3)]">
                        <Hourglass className="h-10 w-10 text-blue-400 animate-spin-slow" />
                    </div>
                    <div className="space-y-2">
                        <h3 className="text-2xl font-black text-blue-400 italic uppercase tracking-tighter">قيد المصادقة الجنائية</h3>
                        <p className="text-xs font-bold text-blue-200/60 leading-relaxed px-6">
                            تمَّ إرسال برهان الدفع إلى القائد. تذكرتك الذكية مفتوحة بالأسفل، وسيختفي قفل الحماية بمجرد مطابقة السند.
                        </p>
                    </div>
                </div>

                <div className="flex flex-col items-center gap-2 py-5 bg-black/40 border-2 border-dashed border-blue-500/20 rounded-[2rem] shadow-inner relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500/40 to-transparent" />
                    <span className="text-[10px] font-black text-blue-400/60 uppercase tracking-[0.3em] flex items-center gap-2">
                        <FileDigit className="h-4 w-4" /> بصمة السند الرقمي الموحد
                    </span>
                    <span className="text-3xl font-black font-mono text-blue-400 tracking-[0.2em]">
                        {booking.depositVoucherId || '---'}
                    </span>
                </div>
            </CardContent>
        </Card>
    );
};

export const PendingConfirmationCard = ({ booking, trip }: { booking: Booking, trip?: Trip | null }) => {
    const locale = useLocale();
    return (
        <Card className="border-primary/30 border-2 bg-primary/5 mb-6 rounded-[2.5rem] overflow-hidden shadow-xl animate-in zoom-in duration-700">
            <CardHeader className="bg-primary/10 p-6 border-b border-primary/10">
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle className="text-xl font-black tracking-tighter text-primary">بانتظار نداء القائد</CardTitle>
                        <CardDescription className="text-xs font-bold text-muted-foreground uppercase tracking-widest mt-1">Status: Pending Carrier Seal</CardDescription>
                    </div>
                    <div className="bg-primary/20 p-3 rounded-2xl border border-primary/30">
                        <Radar className="h-6 w-6 text-primary animate-pulse" />
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-6">
                <div className="bg-black/20 p-4 rounded-2xl border border-white/5 space-y-3">
                    <div className="flex justify-between items-center text-xs">
                        <span className="font-bold opacity-40 uppercase">المسار:</span>
                        <span className="font-black text-white">{trip ? `${getCityName(trip.origin, locale)} ◄ ${getCityName(trip.destination, locale)}` : 'جاري جلب الإحداثيات...'}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                        <span className="font-bold opacity-40 uppercase">عدد المقاعد:</span>
                        <span className="font-mono font-black text-white">{booking.seats}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-white/5">
                        <span className="font-black text-primary uppercase text-[10px]">المبلغ الكلي:</span>
                        <span className="font-black text-xl text-primary">{booking.totalPrice.toFixed(2)} {booking.currency}</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export const AwaitingOffersCard = ({
    trip,
    offerCount,
    matchingTripCount,
    offers,
    onClick,
    onWithdraw
}: {
    trip: Trip,
    offerCount: number,
    matchingTripCount?: number,
    offers?: Offer[],
    onClick: () => void,
    onWithdraw?: () => void
}) => {
    const router = useRouter();
    const locale = useLocale();

    const findCountryByCity = (cityKey: string) => {
        return Object.keys(CITIES).find(countryKey => (CITIES as any)[countryKey].cities.includes(cityKey));
    };

    const handleRadarRedirect = (e: React.MouseEvent) => {
        e.stopPropagation();
        triggerHaptic('light'); 
        const oc = findCountryByCity(trip.origin);
        const dc = findCountryByCity(trip.destination);
        const date = trip.departureDate.split('T')[0];

        router.push(`/dashboard?o=${trip.origin}&d=${trip.destination}&oc=${oc || ''}&dc=${dc || ''}&dt=${date}&s=${trip.passengers || 1}`);
    };

    return (
        <Card className="border-primary/20 border-2 bg-card/40 backdrop-blur-xl mb-6 overflow-hidden shadow-2xl rounded-[3rem] animate-in slide-in-from-bottom-4 duration-700">
            {matchingTripCount && matchingTripCount > 0 && (
                <div
                    onClick={handleRadarRedirect}
                    className="bg-primary p-3 text-center text-[10px] font-black text-black uppercase tracking-widest cursor-pointer hover:bg-primary/90 transition-all flex items-center justify-center gap-2 animate-pulse"
                >
                    <Search className="h-3 w-3" />
                    تمَّ رصد {matchingTripCount} رحلة مطابقة في الرادار! احجز فوراً ◄
                </div>
            )}

            <div className="cursor-pointer group" onClick={() => { triggerHaptic('light'); onClick(); }}>
                <CardHeader className="p-8 pb-4">
                    <div className="flex justify-between items-start">
                        <div className="space-y-1">
                            <CardTitle className="text-3xl font-black tracking-tighter text-white italic">{getCityName(trip.origin, locale)} ◄ {getCityName(trip.destination, locale)}</CardTitle>
                            <CardDescription className="text-xs font-bold text-primary/60 uppercase tracking-widest">Scanning Marketplace for Offers</CardDescription>
                        </div>
                        <div className="p-4 bg-primary/10 rounded-[1.5rem] border border-primary/20 group-hover:bg-primary group-hover:text-black transition-all">
                            <Radar className="h-8 w-8 text-primary group-hover:text-black animate-pulse" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-8 pt-0">
                    {(!offers || offers.length === 0) ? (
                        <div className="text-center py-6 space-y-4">
                            <div className="inline-flex flex-col items-center justify-center p-8 bg-black/40 rounded-full border border-white/5 shadow-inner">
                                <span className="text-6xl font-black text-primary/20 leading-none">0</span>
                                <span className="text-[10px] text-muted-foreground font-black uppercase tracking-[0.3em] mt-2">عروض حية</span>
                            </div>
                            <p className="text-sm text-muted-foreground font-bold leading-relaxed max-w-[240px] mx-auto">لم تصلك عروض سيادية بعد. الرادار نشط وسنخطرك فوراً عند أول نبضة عرض.</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-4">
                                <span className="text-lg font-black text-primary italic uppercase">{offerCount} عروض متاحة</span>
                                <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                                    المقارنة والقبول <ArrowRightCircle className="h-4 w-4" />
                                </span>
                            </div>
                            <div className="grid gap-3">
                                {offers.slice(0, 2).map((offer, idx) => (
                                    <div key={offer.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 group-hover:border-primary/20 transition-colors">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-sm font-black text-primary border border-primary/10">
                                                {idx + 1}
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm font-black text-white">{offer.vehicleType || 'مركبة معتمدة'}</p>
                                                <p className="text-[10px] text-muted-foreground font-bold">{offer.estimatedDurationHours} ساعات عبور</p>
                                            </div>
                                        </div>
                                        <div className="text-left">
                                            <p className="text-xl font-black text-primary">{offer.price} <span className="text-[10px] font-bold text-muted-foreground">{offer.currency}</span></p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </CardContent>
            </div>

            {onWithdraw && (
                <div className="p-4 border-t border-white/5 bg-black/20">
                    <Button
                        variant="ghost"
                        className="w-full h-12 text-[10px] font-black text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-2xl transition-all gap-2"
                        onClick={(e) => {
                            e.stopPropagation();
                            triggerHaptic('heavy'); 
                            onWithdraw();
                        }}
                    >
                        <XCircle className="h-4 w-4" />
                        سحب الطلب وإعدام البيانات من السوق
                    </Button>
                </div>
            )}
        </Card>
    );
};
