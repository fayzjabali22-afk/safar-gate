
'use client';

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useMemo } from 'react';
import type { Trip, UserProfile, Booking } from '@/lib/data';
import { Send, Loader2, CreditCard, Banknote, Clipboard, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { useDoc, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { FinancialLogic } from '@/lib/financial-logic';
import { useTranslations } from 'next-intl';
interface BookingPaymentDialogProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    trip: Trip;
    booking?: Booking | null;
    onConfirm: () => void;
    isProcessing?: boolean;
}

/**
 * @component BookingPaymentDialog
 * @description [SC-639-STERILIZED] Using FinancialLogic SSOT.
 */
export function BookingPaymentDialog({
    isOpen,
    onOpenChange,
    trip,
    booking,
    onConfirm,
    isProcessing = false
}: BookingPaymentDialogProps) {
    const { toast } = useToast();
    const firestore = useFirestore();
    const t = useTranslations('booking');
    const carrierProfileRef = useMemo(() => {
        if (!firestore || !trip.carrierId) return null;
        return doc(firestore, 'users', trip.carrierId);
    }, [firestore, trip.carrierId]);

    const { data: carrierProfile } = useDoc<UserProfile>(carrierProfileRef);

    const { totalAmount, depositAmount, remainingAmount, currency, depositPercentage } = useMemo(() => {
        const total = booking?.totalPrice || (trip.price || 0) * (booking?.seats || 1);
        const depositPerc = trip.depositPercentage || 20;

        // [SC-639] SSOT Calculation
        const deposit = FinancialLogic.calculateDeposit(total, depositPerc);
        const remaining = FinancialLogic.calculateRemaining(total, deposit);

        return {
            totalAmount: total,
            depositAmount: deposit,
            remainingAmount: remaining,
            currency: booking?.currency || trip.currency || 'USD',
            depositPercentage: depositPerc,
        };
    }, [trip, booking]);


    const handleCopy = () => {
        const paymentInfo = carrierProfile?.paymentInformation || t('defaultPayment');
        navigator.clipboard.writeText(paymentInfo);
        toast({ title: t('copyPaymentSuccess') });
    };

    const handleSubmit = () => {
        onConfirm();
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !isProcessing && onOpenChange(open)}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{t('completeBookingTitle')}</DialogTitle>
                    <DialogDescription>
                        {t('completeBookingDesc')}
                    </DialogDescription>
                </DialogHeader>

                <ScrollArea className="max-h-[60vh] p-1 pr-4">
                    <div className="space-y-6">

                        {/* Financial Summary */}
                        <div className="space-y-3">
                            <h3 className="font-semibold text-sm flex items-center gap-2">
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs">1</span>
                                {t('finalInvoice')}
                            </h3>
                            <Card className="bg-muted/50">
                                <CardContent className="p-4 space-y-2 text-sm">
                                    <div className="flex justify-between text-muted-foreground">
                                        <span>{t('totalPrice')} ({booking?.seats || trip.passengers || 1} {t('seats')})</span>
                                        <span className="font-bold">{totalAmount.toFixed(2)} {currency}</span>
                                    </div>
                                    <Separator />
                                    <div className="flex justify-between font-bold text-lg pt-1 text-accent-foreground dark:text-accent">
                                        <span className="flex items-center gap-2">
                                            <CreditCard className="inline-block h-5 w-5" />
                                            {t('depositRequired')} ({depositPercentage}%)
                                        </span>
                                        <span>{depositAmount.toFixed(2)} {currency}</span>
                                    </div>
                                    <div className="flex justify-between text-muted-foreground text-xs pt-1">
                                        <span>
                                            <Banknote className="inline-block ml-2 h-4 w-4" />
                                            {t('remaining')}
                                        </span>
                                        <span>{remainingAmount.toFixed(2)} {currency}</span>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Payment Instructions */}
                        <div className="space-y-3">
                            <h3 className="font-semibold text-sm flex items-center gap-2">
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs">2</span>
                                {t('paymentMethod')}
                            </h3>
                            <div className="p-4 border rounded-lg bg-background relative">
                                <Button size="icon" variant="ghost" className="absolute top-2 left-2 h-7 w-7" onClick={handleCopy}>
                                    <Clipboard className="h-4 w-4" />
                                </Button>
                                <p className="text-sm whitespace-pre-wrap">
                                    {carrierProfile?.paymentInformation || t('defaultPayment')}
                                </p>
                            </div>
                        </div>

                        {/* Passenger Details READ-ONLY */}
                        {booking?.passengersDetails && booking.passengersDetails.length > 0 && (
                            <div className="space-y-3">
                                <h3 className="font-semibold text-sm flex items-center gap-2">
                                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs">3</span>
                                    {t('passengersData')} ({booking.passengersDetails.length})
                                </h3>
                                <div className="p-3 border rounded-lg space-y-2 bg-muted/30">
                                    <ul className="list-disc pr-4 space-y-1">
                                        {booking.passengersDetails.map((p, index) => (
                                            <li key={index} className="text-sm">{p.name} ({p.type === 'adult' ? t('adult') : t('child')})</li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        )}

                        <Alert variant="destructive" className="bg-black text-white border-destructive">
                            <Info className="h-4 w-4 !text-destructive" />
                            <AlertTitle className="font-bold !text-destructive">{t('importantNote')}</AlertTitle>
                            <AlertDescription className="text-xs !text-white/80">
                                {t('importantNoteDesc')}
                            </AlertDescription>
                        </Alert>
                    </div>
                </ScrollArea>

                <DialogFooter className="gap-2 pt-4">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => onOpenChange(false)}
                        disabled={isProcessing}
                    >
                        {t('cancel')}
                    </Button>
                    <Button
                        type="submit"
                        onClick={handleSubmit}
                        disabled={isProcessing}
                        className="w-full sm:w-auto min-w-[180px]"
                    >
                        {isProcessing ? (
                            <>
                                <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                                {t('confirming')}
                            </>
                        ) : (
                            <>
                                <Send className="ml-2 h-4 w-4" />
                                {t('confirmTransfer')}
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
