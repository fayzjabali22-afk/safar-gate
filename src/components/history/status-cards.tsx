'use client';

import { useMemo } from 'react';
import { useRouter } from '@/i18n/routing';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
    CreditCard, Hourglass, Radar, RefreshCcw, 
    XCircle, Search, ShieldCheck, FileDigit, Info, Clipboard, 
    ArrowRightCircle, Banknote, Landmark, Wallet as WalletIcon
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
 * @description THE FAST-TRACK PAYMENT CARD (V3.0 - SCR-063)
 * [SCR-063]: Structured Wallet Matrix display with Snapshots.
 */
export const PendingPaymentCard = ({ booking, onClick }: { booking: Booking, trip?: Trip | null, onClick: () => void }) => {
    const locale = useLocale();
    const { toast } = useToast();

    // [SCR-063]: Use Frozen Snapshot from Booking if available, fallback to live profile
    const paymentWallets = booking.paymentSnapshot || [];

    const handleCopy = (e: React.MouseEvent, text: string) => {
        e.stopPropagation();
        navigator.clipboard.writeText(text);
        toast({ title: 'تم نسخ رقم الحساب/الهاتف ✅' });
        triggerHaptic('success');
    };

    return (
        <Card className="border-orange-500 border-2 bg-orange-500/5 cursor-pointer hover:bg-orange-500/10 mb-4 rounded-[2rem] overflow-hidden shadow-xl animate-in zoom-in duration-500" onClick={() => { triggerHaptic('light'); onClick(); }}>
            <CardHeader className="bg-orange-500/10 pb-4">
                <div className="flex justify-between items-start">
                    <div className="space-y-1">
                        <CardTitle className="text-xl font-black text-orange-700">إجراء مالي مطلوب 💳</CardTitle>
                        <CardDescription className="text-xs font-bold text-orange-600/70 uppercase tracking-widest">Action Required: Deposit Payment</CardDescription>
                    </div>
                    <Badge variant="outline" className="flex items-center gap-2 bg-orange-100 text-orange-800 border-orange-300 animate-pulse">
                        <CreditCard className="h-4 w-4" />
                        بانتظار العربون
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
                
                <div className="space-y-3">
                    <p className="text-[10px] font-black text-orange-700 uppercase tracking-widest px-1">وسائل الدفع المعتمدة لهذا الحجز:</p>
                    {paymentWallets.length > 0 ? (
                        <div className="grid grid-cols-1 gap-2">
                            {paymentWallets.map((w: PaymentWallet) => (
                                <div key={w.id} className="flex items-center justify-between p-3 bg-background/80 rounded-2xl border border-orange-200 shadow-sm group">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-orange-500/10 rounded-xl">
                                            {w.type === 'bank' ? <Landmark className="h-4 w-4 text-orange-600" /> : w.type === 'card' ? <CreditCard className="h-4 w-4 text-orange-600" /> : <WalletIcon className="h-4 w-4 text-orange-600" />}
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] font-black text-orange-800">{w.provider}</p>
                                            <p className="text-xs font-mono font-bold text-foreground">{w.accountNumber}</p>
                                            <p className="text-[8px] text-muted-foreground font-bold">باسم: {w.holderName}</p>
                                        </div>
                                    </div>
                                    <Button 
                                        size="icon" 
                                        variant="ghost" 
                                        className="h-8 w-8 text-orange-600 hover:bg-orange-500/10 rounded-full"
                                        onClick={(e) => handleCopy(e, w.accountNumber)}
                                    >
                                        <Clipboard className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-4 bg-background/80 rounded-2xl border border-orange-200 text-center">
                            <p className="text-xs font-bold text-orange-700 italic">الناقل يطلب الدفع نقداً عند الالتقاء.</p>
                        </div>
                    )}
                </div>

                <div className="bg-orange-500/10 p-3 rounded-2xl border border-dashed border-orange-300">
                    <p className="text-[9px] text-orange-800 font-bold text-center leading-relaxed">
                        أكمل عملية التحويل لإحدى المحافظ أعلاه، ثم اضغط على الزر أدناه لتوليد سند الدفع الرقمي وختم تذكرتك.
                    </p>
                </div>

                <Button className="w-full h-14 bg-orange-600 hover:bg-orange-700 text-white font-black text-lg rounded-2xl shadow-lg gap-2 active:scale-95 transition-all">
                    <ArrowRightCircle className="h-5 w-5" /> أكملتُ التحويل، وثّق حجزك الآن
                </Button>
            </CardContent>
        </Card>
    );
};

export const PendingVerificationCard = ({ booking }: { booking: Booking, trip?: Trip | null }) => {
    return (
        <Card className="border-blue-500 border-2 bg-blue-500/5 mb-4 animate-in slide-in-from-top-4 duration-700 rounded-[2.5rem] overflow-hidden shadow-2xl relative">
            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                <ShieldCheck className="h-24 w-24" />
            </div>
            <CardContent className="p-6 space-y-4 text-center">
                <div className="flex flex-col items-center gap-3">
                    <div className="bg-blue-500/20 p-3 rounded-full border border-blue-500/30">
                        <Hourglass className="h-8 w-8 text-blue-600 animate-spin-slow" />
                    </div>
                    <div className="space-y-1">
                        <h3 className="text-xl font-black text-blue-700 italic uppercase tracking-tighter">قيد المصادقة المالية</h3>
                        <p className="text-xs font-bold text-blue-600/70 leading-relaxed px-4">
                            لقد أرسلنا إقرارك بالدفع للقائد. سيقوم الآن بمطابقة رقم السند وتشميع التذكرة نهائياً.
                        </p>
                    </div>
                </div>

                <div className="flex flex-col items-center gap-1 py-3 bg-white border-2 border-dashed border-blue-200 rounded-2xl shadow-inner">
                    <span className="text-[9px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-1">
                        <FileDigit className="h-3 w-3" /> بصمة السند الرقمي الموحد
                    </span>
                    <span className="text-2xl font-black font-mono text-blue-800 tracking-tighter">
                        {booking.depositVoucherId || '---'}
                    </span>
                </div>

                <p className="text-[9px] font-bold text-muted-foreground bg-blue-500/10 py-1.5 rounded-full border border-blue-200">
                    ✨ تذكرتك الذكية مفتوحة بالأسفل، سيختفي القفل فور الختم.
                </p>
            </CardContent>
        </Card>
    );
};

export const PendingConfirmationCard = ({ booking, trip }: { booking: Booking, trip?: Trip | null }) => {
    const locale = useLocale();
    return (
        <Card className="border-primary border-2 bg-primary/5 mb-4 rounded-3xl overflow-hidden">
            <CardHeader className="bg-primary/10">
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-lg">{trip ? `${getCityName(trip.origin, locale)} - ${getCityName(trip.destination, locale)}` : 'بانتظار الناقل...'}</CardTitle>
                        <CardDescription>طلبك وصل للقائد وننتظر قبوله المبدئي.</CardDescription>
                    </div>
                    <Badge variant="outline" className="flex items-center gap-2 bg-yellow-100 text-yellow-800 border-yellow-300">
                        <Radar className="h-4 w-4 animate-pulse" />
                        بانتظار القبول
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="pt-4">
                <div className="text-xs space-y-2 font-bold text-muted-foreground">
                    <p className="flex justify-between"><span>عدد المقاعد:</span> <span className="text-foreground">{booking.seats}</span></p>
                    <p className="flex justify-between"><span>المبلغ المتوقع:</span> <span className="text-primary font-black text-sm">{booking.totalPrice.toFixed(2)} {booking.currency}</span></p>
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

    const isStagnant = useMemo(() => {
        if (!trip.createdAt || offerCount > 0) return false;
        const createdTime = trip.createdAt.seconds ? trip.createdAt.seconds * 1000 : new Date(trip.createdAt).getTime();
        const stagnantThreshold = Date.now() - (35 * 60 * 1000);
        return createdTime < stagnantThreshold;
    }, [trip.createdAt, offerCount]);

    return (
        <Card className="border-primary border-2 bg-primary/5 transition-colors mb-4 overflow-hidden shadow-md rounded-[2rem]">
            {matchingTripCount && matchingTripCount > 0 && (
                <div
                    onClick={handleRadarRedirect}
                    className={cn(
                        "bg-green-600 p-2 text-center text-xs font-bold text-white border-b border-green-700 cursor-pointer hover:bg-green-700 transition-all flex items-center justify-center gap-2",
                        "animate-pulse"
                    )}
                >
                    <Search className="h-3 w-3" />
                    🚀 لا داعي للانتظار! وجدنا {matchingTripCount} رحلة مجدولة تطابق طلبك تماماً. احجز الآن.
                </div>
            )}

            <div className="cursor-pointer hover:bg-primary/10 transition-colors" onClick={() => { triggerHaptic('light'); onClick(); }}>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle className="text-lg font-black">{getCityName(trip.origin, locale)} - {getCityName(trip.destination, locale)}</CardTitle>
                            <CardDescription className="text-xs font-bold">طلبك منشور في السوق وبانتظار الناقلين</CardDescription>
                        </div>
                        <Badge variant="outline" className="flex items-center gap-2 bg-blue-100 text-blue-800 border-blue-300">
                            <Radar className="h-4 w-4 animate-pulse" />
                            بانتظار العروض
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="pb-4">
                    {(!offers || offers.length === 0) ? (
                        <div className="text-center">
                            <div className="inline-flex flex-col items-center justify-center p-4 bg-background/50 rounded-full border border-primary/10 shadow-inner">
                                <span className="text-4xl font-black text-primary leading-none">0</span>
                                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-1">عروض مستلمة</span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-3 font-bold">لم تصلك عروض بعد، سيتم إعلامك فور وصول أي عرض</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-sm font-black text-primary">{offerCount} عروض مستلمة</span>
                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tighter flex items-center gap-1">
                                    <ArrowRightCircle className="h-3 w-3" /> اضغط للمقارنة والقبول
                                </span>
                            </div>
                            {offers.slice(0, 3).map((offer, idx) => (
                                <div key={offer.id} className="flex items-center justify-between p-3 bg-background/60 rounded-xl border border-primary/10 hover:border-primary/30 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-black text-primary">
                                            {idx + 1}
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black text-foreground">{offer.vehicleType || 'مركبة خاصة'}</p>
                                            {offer.estimatedDurationHours && (
                                                <p className="text-[9px] text-muted-foreground/70">{offer.estimatedDurationHours} ساعة</p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-base font-black text-primary">{offer.price} <span className="text-xs font-normal">{offer.currency || 'د.أ'}</span></p>
                                        {offer.depositPercentage !== undefined && offer.depositPercentage > 0 && (
                                            <p className="text-[9px] text-muted-foreground font-bold">عربون {offer.depositPercentage}%</p>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </div>

            {isStagnant && (
                <div className="p-4 border-t border-primary/10 bg-amber-500/5">
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
                            <div className="flex-1">
                                <h4 className="text-sm font-black text-amber-800 dark:text-amber-200">الطلب متأخر قليلاً</h4>
                                <p className="text-[10px] text-amber-700 dark:text-amber-300 mt-1 font-bold">
                                    مرت أكثر من نصف ساعة ولم تصلك عروض كافية. يمكنك إعادة البحث في الرحلات المجدولة.
                                </p>
                                <div className="flex gap-2 mt-3">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-8 text-[10px] bg-white dark:bg-black border-amber-300 hover:bg-amber-100 text-amber-900 font-black rounded-lg"
                                        onClick={handleRadarRedirect}
                                    >
                                        <RefreshCcw className="h-3 w-3 mr-1" />
                                        بحث في المجدول
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {onWithdraw && (
                <CardFooter className="p-0 border-t bg-muted/20">
                    <Button
                        variant="ghost"
                        className="w-full h-10 text-[10px] font-black text-muted-foreground hover:text-destructive hover:bg-destructive/5 rounded-t-none transition-colors gap-2"
                        onClick={(e) => {
                            e.stopPropagation();
                            triggerHaptic('heavy'); 
                            onWithdraw();
                        }}
                    >
                        <XCircle className="h-3.5 w-3.5" />
                        سحب الطلب وإزالته من السوق
                    </Button>
                </CardFooter>
            )}
        </Card>
    );
};
