// 'use client';

// import type { Trip, UserProfile } from '@/lib/data';
// import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
// import { Button } from '@/components/ui/button';
// import { DollarSign, Star, Info, Car, Clock, CheckCircle2, Loader2 } from 'lucide-react';
// import { Badge } from '@/components/ui/badge';
// import { cn } from '@/lib/utils';
// import { BookingSummarySheet } from './booking/booking-summary-sheet';
// import { EmailConfirmDialog } from './booking/email-confirm-dialog';
// import { useState } from 'react';
// import { useFirestore } from '@/firebase';
// import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
// import { useToast } from '@/hooks/use-toast';
// import { useLocale, useTranslations } from 'next-intl';
// import { EMAILJS_CONFIG } from '@/lib/emailjs';

// interface OfferCardProps {
//     offer: any;
//     carrier: UserProfile;
//     onAccept: () => void;
//     isAccepting: boolean;
//     trip: Trip;
// }

// export function OfferCard({ offer, carrier, trip, onAccept, isAccepting }: OfferCardProps) {
//     if (!trip) return null;

//     const firestore = useFirestore();
//     const { toast } = useToast();
//     const locale = useLocale();
//     const t = useTranslations('offerCard');

//     const [isBookingSheetOpen, setIsBookingSheetOpen] = useState(false);
//     const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
//     const [confirmedEmail, setConfirmedEmail] = useState('');
//     const [isSendingEmail, setIsSendingEmail] = useState(false);

//     const handleSheetConfirm = () => {
//         setIsBookingSheetOpen(false);
//         setIsEmailDialogOpen(true);
//     };

//     const handleEmailConfirmed = async (email: string) => {
//         if (!firestore) {
//             console.error('❌ Firestore not initialized');
//             return;
//         }

//         setIsSendingEmail(true);

//         const origin = typeof window !== 'undefined' ? window.location.origin : '';
//         let tokenDocId: string | null = null;

//         try {
//             const tokenDoc = await addDoc(collection(firestore, 'booking_tokens'), {
//                 email,
//                 tripId: trip.id,
//                 carrierId: offer.carrierId,
//                 carrierTripId: offer.carrierTripId,
//                 price: offer.price,
//                 currency: offer.currency,
//                 seatCount: trip.passengers || 1,
//                 status: 'pending',
//                 createdAt: serverTimestamp(),
//                 expiresAt: new Date(Date.now() + 30 * 60 * 1000),
//             });
//             console.log('✅ Token created:', tokenDoc.id);
//             tokenDocId = tokenDoc.id;

//             const confirmUrl = `${origin}/${locale}/confirm-booking?token=${tokenDocId}`;

//             const emailRes = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
//                 method: 'POST',
//                 headers: { 'Content-Type': 'application/json' },
//                 body: JSON.stringify({
//                     // service_id: process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID!,
//                     // template_id: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID!,
//                     // user_id: process.env.NEXT_PUBLIC_EMAILJS_USER_ID!,
//                     service_id: EMAILJS_CONFIG.serviceId,
//                     template_id: EMAILJS_CONFIG.templateId,
//                     user_id: EMAILJS_CONFIG.userId,
//                     // template_params: {
//                     //     to_email: email,
//                     //     trip_origin: trip.origin || '--',
//                     //     trip_destination: trip.destination || '--',
//                     //     carrier_name: trip.carrierName || '--',
//                     //     ticket_price: `${trip.price} ${trip.currency}`,
//                     //     deposit_amount: `${((trip.price ?? 0) * ((trip.depositPercentage ?? 0) / 100)).toFixed(2)}`,
//                     //     total_due: `${trip.price} ${trip.currency}`,
//                     //     departure_time: trip.departureDate || '--',
//                     //     meeting_point: trip.meetingPoint || '--',
//                     //     confirm_url: confirmUrl,
//                     // },
//                     template_params: {
//                         to_email: email,
//                         trip_origin: trip.origin || '--',
//                         trip_destination: trip.destination || '--',
//                         carrier_name: trip.carrierName || '--',
//                         ticket_price: `${offer.price} ${offer.currency}`,          // ← من الـ offer مش الـ trip
//                         deposit_percentage: `${offer.depositPercentage || 0}%`,    // ← أضف
//                         deposit_amount: `${((offer.price ?? 0) * ((offer.depositPercentage ?? 0) / 100)).toFixed(2)} ${offer.currency}`, // ← من الـ offer
//                         total_due: `${offer.price} ${offer.currency}`,             // ← من الـ offer
//                         departure_time: trip.departureDate || '--',
//                         meeting_point: trip.meetingPoint || '--',
//                         confirm_url: confirmUrl,
//                     },
//                 }),
//             });

//             if (!emailRes.ok) throw new Error(`EmailJS error: ${emailRes.status}`);

//             setConfirmedEmail(email);
//             setIsEmailDialogOpen(false);
//             toast({
//                 title: t('emailSent'),
//                 description: `${t('emailSentDesc')} ${email}`,
//                 duration: 8000
//             });

//             onAccept();

//         } catch (error: any) {
//             console.error('Email error:', error);
//             console.error('❌ Full error:', error); // شوف الـ console بعد كده
//             if (tokenDocId) {
//                 const confirmUrl = `${origin}/${locale}/confirm-booking?token=${tokenDocId}`;
//                 toast({
//                     title: t('emailFailed'),
//                     description: t('emailFailedDesc'),
//                     duration: 15000,
//                     action: (
//                         <Button size="sm" onClick={() => window.open(confirmUrl, '_blank')}>
//                             {t('continueBooking')}
//                         </Button>
//                     ),
//                 });
//                 setIsEmailDialogOpen(false);
//                 onAccept();
//             } else {
//                 toast({
//                     variant: 'destructive',
//                     title: t('emailError'),
//                     description: t('emailErrorDesc'),
//                 });
//             }
//         } finally {
//             setIsSendingEmail(false);
//         }
//     };

//     return (
//         <div className={cn(
//             "relative bg-card border rounded-2xl overflow-hidden shadow-sm transition-all h-full flex flex-col",
//             offer.isLowestPrice && "border-green-500/50 ring-1 ring-green-500/20",
//             offer.isHighestRated && !offer.isLowestPrice && "border-amber-500/50 ring-1 ring-amber-500/20"
//         )}>
//             <div className="absolute top-3 right-3 left-3 flex justify-between z-10 pointer-events-none">
//                 {offer.isLowestPrice && (
//                     <Badge className="bg-green-600 text-white gap-1 shadow-md border-0">
//                         <DollarSign className="h-3 w-3" /> {t('cheapest')}
//                     </Badge>
//                 )}
//                 {offer.isHighestRated && (
//                     <Badge className="bg-amber-500 text-white gap-1 shadow-md border-0 ml-auto">
//                         <Star className="h-3 w-3 fill-current" /> {t('highestRated')}
//                     </Badge>
//                 )}
//             </div>

//             <div className="p-5 pt-12 flex-1 flex flex-col space-y-4">
//                 <div className="flex flex-col items-center text-center space-y-2">
//                     <Avatar className="h-16 w-16 border-2 border-background shadow-sm">
//                         <AvatarImage
//                             src={carrier.photoURL || "/default-avatar.png"}
//                             alt={carrier.firstName || "Carrier"}
//                         />
//                         <AvatarFallback>{carrier.firstName?.charAt(0) || "C"}</AvatarFallback>
//                     </Avatar>
//                     <div>
//                         <h3 className="font-bold text-lg leading-none">{carrier.firstName} {carrier.lastName}</h3>
//                         <div className="flex items-center justify-center gap-1 text-amber-500 text-xs mt-1">
//                             <Star className="h-3 w-3 fill-current" />
//                             <span className="font-bold">{carrier.ratingStats?.average?.toFixed(1) || t('newCarrier')}</span>
//                             <span className="text-muted-foreground font-normal">({carrier.ratingStats?.count || 0})</span>
//                         </div>
//                     </div>
//                 </div>

//                 <div className="h-px bg-border/50 w-full" />

//                 <div className="flex flex-col items-center justify-center py-2 bg-muted/20 rounded-xl">
//                     <div className="flex items-baseline gap-1">
//                         <span className="text-4xl font-black text-primary">{offer.price}</span>
//                         <span className="text-sm font-bold text-muted-foreground">{offer.currency}</span>
//                     </div>
//                     <p className="text-[10px] text-muted-foreground mt-1">{t('totalPrice')}</p>
//                 </div>

//                 <div className="grid grid-cols-2 gap-2 text-xs">
//                     <div className="flex items-center gap-2 p-2 bg-secondary/30 rounded-lg">
//                         <Car className="h-3.5 w-3.5 text-primary" />
//                         <span className="truncate">{offer.vehicleType}</span>
//                     </div>
//                     <div className="flex items-center gap-2 p-2 bg-secondary/30 rounded-lg">
//                         <Clock className="h-3.5 w-3.5 text-primary" />
//                         <span>{offer.estimatedDurationHours}  {t('hours')}</span>
//                     </div>
//                 </div>

//                 <div className="space-y-1.5 pt-2">
//                     <p className="text-[10px] font-bold text-muted-foreground flex items-center gap-1">
//                         <Info className="h-3 w-3" /> {t('carrierConditions')}
//                     </p>
//                     <div className="p-3 bg-muted/50 rounded-lg border border-dashed text-xs leading-relaxed text-foreground/90 max-h-24 overflow-y-auto">
//                         {offer.notes || offer.conditions || t('noConditions')}
//                     </div>
//                 </div>
//             </div>

//             <div className="p-4 bg-muted/30 border-t mt-auto">
//                 <Button
//                     className="w-full h-12 gap-2 font-bold text-base shadow-lg active:scale-95 transition-transform"
//                     onClick={() => setIsBookingSheetOpen(true)}
//                     disabled={isAccepting || isSendingEmail}
//                 >
//                     {isAccepting || isSendingEmail
//                         ? <Loader2 className="h-5 w-5 animate-spin" />
//                         : <><CheckCircle2 className="h-5 w-5" />{t('acceptOffer')}</>
//                     }
//                 </Button>
//             </div>

//             <BookingSummarySheet
//                 isOpen={isBookingSheetOpen}
//                 onClose={() => setIsBookingSheetOpen(false)}
//                 onConfirm={handleSheetConfirm}
//                 trip={trip}
//                 countryCode={trip?.currency === 'IQD' ? 'IQ' : 'JO'}
//             />

//             {isEmailDialogOpen && (
//                 <EmailConfirmDialog
//                     isOpen={isEmailDialogOpen}
//                     onClose={() => setIsEmailDialogOpen(false)}
//                     onConfirm={handleEmailConfirmed}
//                     trip={trip}
//                 />
//             )}
//         </div>
//     );
// }


'use client';

import type { Trip, UserProfile } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DollarSign, Star, Info, Car, Clock, CheckCircle2, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { BookingSummarySheet } from './booking/booking-summary-sheet';
import { EmailConfirmDialog } from './booking/email-confirm-dialog';
import { useState } from 'react';
import { useFirestore } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useLocale, useTranslations } from 'next-intl';
import { EMAILJS_CONFIG } from '@/lib/emailjs';
import { useHistoryOps } from '@/hooks/use-history-ops';
import { useUser } from '@/firebase';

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
    const [createdBookingId, setCreatedBookingId] = useState<string | null>(null);
    const { user } = useUser();
    const { handleAcceptOffer, isProcessingOffer } = useHistoryOps(user);

    const handleSheetConfirm = async () => {
        setIsBookingSheetOpen(false);
        // [FIX]: نخلق الـ booking أولاً ونحصل على bookingId قبل ما نفتح الإيميل
        await handleAcceptOffer(trip, offer, (bookingId: string) => {
            setCreatedBookingId(bookingId);
            setIsEmailDialogOpen(true);
        });
    };

    const handleEmailConfirmed = async (email: string) => {
        if (!firestore) {
            console.error('❌ Firestore not initialized');
            return;
        }

        setIsSendingEmail(true);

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
                // [FIX]: نحط bookingId في الـ token عشان confirm-booking يعدّل الـ booking الموجود
                bookingId: createdBookingId || null,
                status: 'pending',
                createdAt: serverTimestamp(),
                expiresAt: new Date(Date.now() + 30 * 60 * 1000),
            });
            console.log('✅ Token created:', tokenDoc.id);
            tokenDocId = tokenDoc.id;

            const confirmUrl = `${origin}/${locale}/confirm-booking?token=${tokenDocId}`;

            const emailRes = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    // service_id: process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID!,
                    // template_id: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID!,
                    // user_id: process.env.NEXT_PUBLIC_EMAILJS_USER_ID!,
                    service_id: EMAILJS_CONFIG.serviceId,
                    template_id: EMAILJS_CONFIG.templateId,
                    user_id: EMAILJS_CONFIG.userId,
                    // template_params: {
                    //     to_email: email,
                    //     trip_origin: trip.origin || '--',
                    //     trip_destination: trip.destination || '--',
                    //     carrier_name: trip.carrierName || '--',
                    //     ticket_price: `${trip.price} ${trip.currency}`,
                    //     deposit_amount: `${((trip.price ?? 0) * ((trip.depositPercentage ?? 0) / 100)).toFixed(2)}`,
                    //     total_due: `${trip.price} ${trip.currency}`,
                    //     departure_time: trip.departureDate || '--',
                    //     meeting_point: trip.meetingPoint || '--',
                    //     confirm_url: confirmUrl,
                    // },
                    template_params: {
                        to_email: email,
                        trip_origin: trip.origin || '--',
                        trip_destination: trip.destination || '--',
                        carrier_name: trip.carrierName || '--',
                        ticket_price: `${offer.price} ${offer.currency}`,          // ← من الـ offer مش الـ trip
                        deposit_percentage: `${offer.depositPercentage || 0}%`,    // ← أضف
                        deposit_amount: `${((offer.price ?? 0) * ((offer.depositPercentage ?? 0) / 100)).toFixed(2)} ${offer.currency}`, // ← من الـ offer
                        total_due: `${offer.price} ${offer.currency}`,             // ← من الـ offer
                        departure_time: trip.departureDate || '--',
                        meeting_point: trip.meetingPoint || '--',
                        confirm_url: confirmUrl,
                    },
                }),
            });

            if (!emailRes.ok) throw new Error(`EmailJS error: ${emailRes.status}`);

            setConfirmedEmail(email);
            setIsEmailDialogOpen(false);
            toast({
                title: t('emailSent'),
                description: `${t('emailSentDesc')} ${email}`,
                duration: 8000
            });

            onAccept();

        } catch (error: any) {
            console.error('Email error:', error);
            console.error('❌ Full error:', error); // شوف الـ console بعد كده
            if (tokenDocId) {
                const confirmUrl = `${origin}/${locale}/confirm-booking?token=${tokenDocId}`;
                toast({
                    title: t('emailFailed'),
                    description: t('emailFailedDesc'),
                    duration: 15000,
                    action: (
                        <Button size="sm" onClick={() => window.open(confirmUrl, '_blank')}>
                            {t('continueBooking')}
                        </Button>
                    ),
                });
                setIsEmailDialogOpen(false);
                onAccept();
            } else {
                toast({
                    variant: 'destructive',
                    title: t('emailError'),
                    description: t('emailErrorDesc'),
                });
            }
        } finally {
            setIsSendingEmail(false);
        }
    };

    return (
        <div className={cn(
            "relative bg-card border rounded-2xl overflow-hidden shadow-sm transition-all h-full flex flex-col",
            offer.isLowestPrice && "border-green-500/50 ring-1 ring-green-500/20",
            offer.isHighestRated && !offer.isLowestPrice && "border-amber-500/50 ring-1 ring-amber-500/20"
        )}>
            <div className="absolute top-3 right-3 left-3 flex justify-between z-10 pointer-events-none">
                {offer.isLowestPrice && (
                    <Badge className="bg-green-600 text-white gap-1 shadow-md border-0">
                        <DollarSign className="h-3 w-3" /> {t('cheapest')}
                    </Badge>
                )}
                {offer.isHighestRated && (
                    <Badge className="bg-amber-500 text-white gap-1 shadow-md border-0 ml-auto">
                        <Star className="h-3 w-3 fill-current" /> {t('highestRated')}
                    </Badge>
                )}
            </div>

            <div className="p-5 pt-12 flex-1 flex flex-col space-y-4">
                <div className="flex flex-col items-center text-center space-y-2">
                    <Avatar className="h-16 w-16 border-2 border-background shadow-sm">
                        <AvatarImage
                            src={carrier.photoURL || "/default-avatar.png"}
                            alt={carrier.firstName || "Carrier"}
                        />
                        <AvatarFallback>{carrier.firstName?.charAt(0) || "C"}</AvatarFallback>
                    </Avatar>
                    <div>
                        <h3 className="font-bold text-lg leading-none">{carrier.firstName} {carrier.lastName}</h3>
                        <div className="flex items-center justify-center gap-1 text-amber-500 text-xs mt-1">
                            <Star className="h-3 w-3 fill-current" />
                            <span className="font-bold">{carrier.ratingStats?.average?.toFixed(1) || t('newCarrier')}</span>
                            <span className="text-muted-foreground font-normal">({carrier.ratingStats?.count || 0})</span>
                        </div>
                    </div>
                </div>

                <div className="h-px bg-border/50 w-full" />

                <div className="flex flex-col items-center justify-center py-2 bg-muted/20 rounded-xl">
                    <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-black text-primary">{offer.price}</span>
                        <span className="text-sm font-bold text-muted-foreground">{offer.currency}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">{t('totalPrice')}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-2 p-2 bg-secondary/30 rounded-lg">
                        <Car className="h-3.5 w-3.5 text-primary" />
                        <span className="truncate">{offer.vehicleType}</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 bg-secondary/30 rounded-lg">
                        <Clock className="h-3.5 w-3.5 text-primary" />
                        <span>{offer.estimatedDurationHours}  {t('hours')}</span>
                    </div>
                </div>

                <div className="space-y-1.5 pt-2">
                    <p className="text-[10px] font-bold text-muted-foreground flex items-center gap-1">
                        <Info className="h-3 w-3" /> {t('carrierConditions')}
                    </p>
                    <div className="p-3 bg-muted/50 rounded-lg border border-dashed text-xs leading-relaxed text-foreground/90 max-h-24 overflow-y-auto">
                        {offer.notes || offer.conditions || t('noConditions')}
                    </div>
                </div>
            </div>

            <div className="p-4 bg-muted/30 border-t mt-auto">
                <Button
                    className="w-full h-12 gap-2 font-bold text-base shadow-lg active:scale-95 transition-transform"
                    onClick={() => setIsBookingSheetOpen(true)}
                    disabled={isAccepting || isSendingEmail}
                >
                    {isAccepting || isSendingEmail
                        ? <Loader2 className="h-5 w-5 animate-spin" />
                        : <><CheckCircle2 className="h-5 w-5" />{t('acceptOffer')}</>
                    }
                </Button>
            </div>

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