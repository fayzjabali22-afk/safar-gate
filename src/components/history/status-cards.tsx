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
import { useLocale, useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { triggerHaptic } from '@/lib/utils';

/**
 * @component PendingPaymentCard
 * @description THE REINFORCED SOVEREIGN PAYMENT HUB (V4.0 - LUXURY EDITION)
 * [SCR-066]: Radiant design with high contrast for financial actions.
 */
export const PendingPaymentCard = ({ booking, onClick }: { booking: Booking, trip?: Trip | null, onClick: () => void }) => {
    const locale = useLocale();
    const t = useTranslations('PendingPaymentCard')
    return (
        <Card className="border-orange-500 border-2 bg-orange-500/5 cursor-pointer hover:bg-orange-500/10 mb-4" onClick={() => { triggerHaptic('light'); onClick(); }}>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-lg">{trip ? `${getCityName(trip.origin, locale)} - ${getCityName(trip.destination, locale)}` : t('loading')}</CardTitle>
                        <CardDescription>{t('withCarrier')}: {trip?.carrierName || '...'}</CardDescription>
                    </div>
                    <Badge variant="outline" className="flex items-center gap-2 bg-orange-100 text-orange-800 border-orange-300">
                        <CreditCard className="h-4 w-4 animate-pulse" />
                        {t('waitingDeposit')}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent>
                <p className="font-bold text-center text-orange-600">
                    {t('accptCarrier')}
                </p>
            </CardContent>
        </Card>
    );
};

export const PendingConfirmationCard = ({ booking, trip }: { booking: Booking, trip?: Trip | null }) => {
    const locale = useLocale();
    const t = useTranslations('PendingPaymentCard')

    return (
        <Card className="border-primary/30 border-2 bg-primary/5 mb-6 rounded-[2.5rem] overflow-hidden shadow-xl animate-in zoom-in duration-700">
            <CardHeader className="bg-primary/10 p-6 border-b border-primary/10">
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle className="text-lg">{trip ? `${getCityName(trip.origin, locale)} - ${getCityName(trip.destination, locale)}` : t('loading')}</CardTitle>
                        <CardDescription>{t('withCarrier')}: {trip?.carrierName || '...'}</CardDescription>
                    </div>
                    <Badge variant="outline" className="flex items-center gap-2 bg-yellow-100 text-yellow-800 border-yellow-300">
                        <Hourglass className="h-4 w-4 animate-spin" />
                        {t('waitingAccpt')}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent>
                <div className="text-sm space-y-1">
                    <p><strong>{t('seatsNum')}:</strong> {booking.seats}</p>
                    <p><strong>{t('totalPrice')}:</strong> {booking.totalPrice.toFixed(2)} {booking.currency}</p>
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
    const t = useTranslations('statusCards');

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
                        <div>
                            <CardTitle className="text-lg">{getCityName(trip.origin, locale)} - {getCityName(trip.destination, locale)}</CardTitle>
                            <CardDescription>{t('awaitingOffers.publishedInMarket')}</CardDescription>
                        </div>
                        <Badge variant="outline" className="flex items-center gap-2 bg-blue-100 text-blue-800 border-blue-300">
                            <Radar className="h-4 w-4 animate-pulse" />
                            {t('awaitingOffers.badge')}
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="p-8 pt-0">
                    {(!offers || offers.length === 0) ? (
                        <div className="text-center">
                            <div className="inline-flex flex-col items-center justify-center p-4 bg-background/50 rounded-full border border-primary/10 shadow-inner">
                                <span className="text-4xl font-black text-primary leading-none">0</span>
                                <span className="text-[0.5rem] text-muted-foreground font-bold uppercase tracking-widest mt-1 ">{t('awaitingOffers.offReceived')}</span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-3">{t('awaitingOffers.havenotReq')}</p>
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

            {isStagnant && (
                <div className="p-4 border-t border-primary/10">
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
                            <div className="flex-1">
                                <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-200">{t('stagnation.title')}</h4>
                                <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                                    {t('stagnation.description')}
                                </p>
                                <div className="flex gap-2 mt-3">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-8 text-xs bg-white dark:bg-black border-amber-300 hover:bg-amber-100 text-amber-900"
                                        onClick={handleRadarRedirect}
                                    >
                                        <RefreshCcw className="h-3 w-3 mr-1" />
                                        {t('stagnation.searchScheduled')}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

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
                        <XCircle className="h-3.5 w-3.5" />
                        {t('awaitingOffers.withdraw')}
                    </Button>
                </div>
            )}
        </Card>
    );
};
