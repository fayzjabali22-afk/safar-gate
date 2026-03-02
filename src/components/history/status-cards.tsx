'use client';

import { useMemo } from 'react';
import { useRouter } from '@/i18n/routing'; 
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CreditCard, Hourglass, Radar, AlertTriangle, RefreshCcw, XCircle, Search } from 'lucide-react';
import type { Trip, Booking } from '@/lib/data';
import { getCityName, CITIES } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { useLocale } from 'next-intl';
import { cn } from '@/lib/utils';
import { triggerHaptic } from '@/lib/utils';

export const PendingPaymentCard = ({ booking, trip, onClick }: { booking: Booking, trip?: Trip | null, onClick: () => void }) => {
    const locale = useLocale();
    return (
        <Card className="border-orange-500 border-2 bg-orange-500/5 cursor-pointer hover:bg-orange-500/10 mb-4" onClick={() => { triggerHaptic('light'); onClick(); }}>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-lg">{trip ? `${getCityName(trip.origin, locale)} - ${getCityName(trip.destination, locale)}` : 'جاري التحميل...'}</CardTitle>
                        <CardDescription>مع الناقل: {trip?.carrierName || '...'}</CardDescription>
                    </div>
                     <Badge variant="outline" className="flex items-center gap-2 bg-orange-100 text-orange-800 border-orange-300">
                        <CreditCard className="h-4 w-4 animate-pulse" />
                        بانتظار دفع العربون
                    </Badge>
                </div>
            </CardHeader>
            <CardContent>
                <p className="font-bold text-center text-orange-600">
                    وافق الناقل على طلبك. اضغط هنا لإتمام عملية الدفع وتأكيد حجزك.
                </p>
            </CardContent>
        </Card>
    );
};

export const PendingConfirmationCard = ({ booking, trip }: { booking: Booking, trip?: Trip | null }) => {
    const locale = useLocale();
    return (
        <Card className="border-primary border-2 bg-primary/5 mb-4">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-lg">{trip ? `${getCityName(trip.origin, locale)} - ${getCityName(trip.destination, locale)}` : 'جاري التحميل...'}</CardTitle>
                        <CardDescription>مع الناقل: {trip?.carrierName || '...'}</CardDescription>
                    </div>
                     <Badge variant="outline" className="flex items-center gap-2 bg-yellow-100 text-yellow-800 border-yellow-300">
                        <Hourglass className="h-4 w-4 animate-spin" />
                        بانتظار موافقة الناقل
                    </Badge>
                </div>
            </CardHeader>
            <CardContent>
                <div className="text-sm space-y-1">
                    <p><strong>عدد المقاعد:</strong> {booking.seats}</p>
                    <p><strong>السعر الإجمالي:</strong> {booking.totalPrice.toFixed(2)} {booking.currency}</p>
                </div>
            </CardContent>
        </Card>
    );
};

export const AwaitingOffersCard = ({ 
    trip, 
    offerCount, 
    matchingTripCount, 
    onClick, 
    onWithdraw 
}: { 
    trip: Trip, 
    offerCount: number, 
    matchingTripCount?: number, 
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
        triggerHaptic('light'); // Native feel on click
        const oc = findCountryByCity(trip.origin);
        const dc = findCountryByCity(trip.destination);
        const date = trip.departureDate.split('T')[0];
        
        router.push(`/dashboard?o=${trip.origin}&d=${trip.destination}&oc=${oc || ''}&dc=${dc || ''}&dt=${date}&s=${trip.passengers || 1}`);
    };

    const isStagnant = useMemo(() => {
        if (!trip.createdAt || offerCount > 0) return false;
        const createdTime = trip.createdAt.seconds ? trip.createdAt.seconds * 1000 : new Date(trip.createdAt).getTime();
        const oneHourAgo = Date.now() - (60 * 60 * 1000);
        return createdTime < oneHourAgo;
    }, [trip.createdAt, offerCount]);

    return (
        <Card className="border-primary border-2 bg-primary/5 transition-colors mb-4 overflow-hidden shadow-md">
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
                            <CardTitle className="text-lg">{getCityName(trip.origin, locale)} - {getCityName(trip.destination, locale)}</CardTitle>
                            <CardDescription>طلبك منشور في السوق وبانتظار الناقلين</CardDescription>
                        </div>
                        <Badge variant="outline" className="flex items-center gap-2 bg-blue-100 text-blue-800 border-blue-300">
                            <Radar className="h-4 w-4 animate-pulse" />
                            بانتظار العروض
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="pb-4 text-center">
                    <div className="inline-flex flex-col items-center justify-center p-4 bg-background/50 rounded-full border border-primary/10 shadow-inner">
                        <span className="text-4xl font-black text-primary leading-none">{offerCount}</span>
                        <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-1">عروض مستلمة</span>
                    </div>
                </CardContent>
            </div>
            
            {isStagnant && (
                <div className="p-4 border-t border-primary/10">
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
                            <div className="flex-1">
                                <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-200">الطلب متأخر قليلاً</h4>
                                <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                                    مرت ساعة ولم تصلك عروض كافية. يمكنك إعادة البحث في الرحلات المجدولة.
                                </p>
                                <div className="flex gap-2 mt-3">
                                    <Button 
                                        variant="outline" 
                                        size="sm" 
                                        className="h-8 text-xs bg-white dark:bg-black border-amber-300 hover:bg-amber-100 text-amber-900"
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
                        className="w-full h-10 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/5 rounded-t-none transition-colors gap-2"
                        onClick={(e) => {
                            e.stopPropagation();
                            triggerHaptic('heavy'); // Warning pulse for destructive action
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
