
// 'use client';

// import {
//     Dialog,
//     DialogContent,
//     DialogHeader,
//     DialogTitle,
//     DialogDescription,
//     DialogFooter,
// } from '@/components/ui/dialog';
// import { Button } from '@/components/ui/button';
// import { ScrollArea } from '@/components/ui/scroll-area';
// import { useMemo } from 'react';
// import type { Trip, UserProfile, Booking } from '@/lib/data';
// import { Send, Loader2, CreditCard, Banknote, Clipboard, Info } from 'lucide-react';
// import { useToast } from '@/hooks/use-toast';
// import { Card, CardContent } from '@/components/ui/card';
// import { Separator } from '@/components/ui/separator';
// import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
// import { useDoc, useFirestore } from '@/firebase';
// import { doc } from 'firebase/firestore';
// import { FinancialLogic } from '@/lib/financial-logic';
// import { useTranslations } from 'next-intl';
// interface BookingPaymentDialogProps {
//     isOpen: boolean;
//     onOpenChange: (isOpen: boolean) => void;
//     trip: Trip;
//     booking?: Booking | null;
//     onConfirm: () => void;
//     isProcessing?: boolean;
// }

// /**
//  * @component BookingPaymentDialog
//  * @description [SC-639-STERILIZED] Using FinancialLogic SSOT.
//  */
// export function BookingPaymentDialog({
//     isOpen,
//     onOpenChange,
//     trip,
//     booking,
//     onConfirm,
//     isProcessing = false
// }: BookingPaymentDialogProps) {
//     const { toast } = useToast();
//     const firestore = useFirestore();
//     const t = useTranslations('booking');
//     const carrierProfileRef = useMemo(() => {
//         if (!firestore || !trip.carrierId) return null;
//         return doc(firestore, 'users', trip.carrierId);
//     }, [firestore, trip.carrierId]);

//     const { data: carrierProfile } = useDoc<UserProfile>(carrierProfileRef);

//     const { totalAmount, depositAmount, remainingAmount, currency, depositPercentage } = useMemo(() => {
//         const total = booking?.totalPrice || (trip.price || 0) * (booking?.seats || 1);
//         const depositPerc = trip.depositPercentage || 20;

//         // [SC-639] SSOT Calculation
//         const deposit = FinancialLogic.calculateDeposit(total, depositPerc);
//         const remaining = FinancialLogic.calculateRemaining(total, deposit);

//         return {
//             totalAmount: total,
//             depositAmount: deposit,
//             remainingAmount: remaining,
//             currency: booking?.currency || trip.currency || 'USD',
//             depositPercentage: depositPerc,
//         };
//     }, [trip, booking]);


//     const handleCopy = () => {
//         const paymentInfo = carrierProfile?.paymentInformation || t('defaultPayment');
//         navigator.clipboard.writeText(paymentInfo);
//         toast({ title: t('copyPaymentSuccess') });
//     };

//     const handleSubmit = () => {
//         onConfirm();
//     };

//     return (
//         <Dialog open={isOpen} onOpenChange={(open) => !isProcessing && onOpenChange(open)}>
//             <DialogContent className="sm:max-w-lg">
//                 <DialogHeader>
//                     <DialogTitle>{t('completeBookingTitle')}</DialogTitle>
//                     <DialogDescription>
//                         {t('completeBookingDesc')}
//                     </DialogDescription>
//                 </DialogHeader>

//                 <ScrollArea className="max-h-[60vh] p-1 pr-4">
//                     <div className="space-y-6">

//                         {/* Financial Summary */}
//                         <div className="space-y-3">
//                             <h3 className="font-semibold text-sm flex items-center gap-2">
//                                 <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs">1</span>
//                                 {t('finalInvoice')}
//                             </h3>
//                             <Card className="bg-muted/50">
//                                 <CardContent className="p-4 space-y-2 text-sm">
//                                     <div className="flex justify-between text-muted-foreground">
//                                         <span>{t('totalPrice')} ({booking?.seats || trip.passengers || 1} {t('seats')})</span>
//                                         <span className="font-bold">{totalAmount.toFixed(2)} {currency}</span>
//                                     </div>
//                                     <Separator />
//                                     <div className="flex justify-between font-bold text-lg pt-1 text-accent-foreground dark:text-accent">
//                                         <span className="flex items-center gap-2">
//                                             <CreditCard className="inline-block h-5 w-5" />
//                                             {t('depositRequired')} ({depositPercentage}%)
//                                         </span>
//                                         <span>{depositAmount.toFixed(2)} {currency}</span>
//                                     </div>
//                                     <div className="flex justify-between text-muted-foreground text-xs pt-1">
//                                         <span>
//                                             <Banknote className="inline-block ml-2 h-4 w-4" />
//                                             {t('remaining')}
//                                         </span>
//                                         <span>{remainingAmount.toFixed(2)} {currency}</span>
//                                     </div>
//                                 </CardContent>
//                             </Card>
//                         </div>

//                         {/* Payment Instructions */}
//                         <div className="space-y-3">
//                             <h3 className="font-semibold text-sm flex items-center gap-2">
//                                 <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs">2</span>
//                                 {t('paymentMethod')}
//                             </h3>
//                             <div className="p-4 border rounded-lg bg-background relative">
//                                 <Button size="icon" variant="ghost" className="absolute top-2 left-2 h-7 w-7" onClick={handleCopy}>
//                                     <Clipboard className="h-4 w-4" />
//                                 </Button>
//                                 <p className="text-sm whitespace-pre-wrap">
//                                     {carrierProfile?.paymentInformation || t('defaultPayment')}
//                                 </p>
//                             </div>
//                         </div>

//                         {/* Passenger Details READ-ONLY */}
//                         {booking?.passengersDetails && booking.passengersDetails.length > 0 && (
//                             <div className="space-y-3">
//                                 <h3 className="font-semibold text-sm flex items-center gap-2">
//                                     <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs">3</span>
//                                     {t('passengersData')} ({booking.passengersDetails.length})
//                                 </h3>
//                                 <div className="p-3 border rounded-lg space-y-2 bg-muted/30">
//                                     <ul className="list-disc pr-4 space-y-1">
//                                         {booking.passengersDetails.map((p, index) => (
//                                             <li key={index} className="text-sm">{p.name} ({p.type === 'adult' ? t('adult') : t('child')})</li>
//                                         ))}
//                                     </ul>
//                                 </div>
//                             </div>
//                         )}

//                         <Alert variant="destructive" className="bg-black text-white border-destructive">
//                             <Info className="h-4 w-4 !text-destructive" />
//                             <AlertTitle className="font-bold !text-destructive">{t('importantNote')}</AlertTitle>
//                             <AlertDescription className="text-xs !text-white/80">
//                                 {t('importantNoteDesc')}
//                             </AlertDescription>
//                         </Alert>
//                     </div>
//                 </ScrollArea>

//                 <DialogFooter className="gap-2 pt-4">
//                     <Button
//                         type="button"
//                         variant="ghost"
//                         onClick={() => onOpenChange(false)}
//                         disabled={isProcessing}
//                     >
//                         {t('cancel')}
//                     </Button>
//                     <Button
//                         type="submit"
//                         onClick={handleSubmit}
//                         disabled={isProcessing}
//                         className="w-full sm:w-auto min-w-[180px]"
//                     >
//                         {isProcessing ? (
//                             <>
//                                 <Loader2 className="ml-2 h-4 w-4 animate-spin" />
//                                 {t('confirming')}
//                             </>
//                         ) : (
//                             <>
//                                 <Send className="ml-2 h-4 w-4" />
//                                 {t('confirmTransfer')}
//                             </>
//                         )}
//                     </Button>
//                 </DialogFooter>
//             </DialogContent>
//         </Dialog>
//     );
// }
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
import { useMemo, useState, useRef } from 'react';
import type { Trip, UserProfile, Booking } from '@/lib/data';
import { Send, Loader2, CreditCard, Banknote, Info, ImagePlus, X, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { useDoc, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { FinancialLogic } from '@/lib/financial-logic';
import { useTranslations } from 'next-intl';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useUser } from '@/firebase';

interface BookingPaymentDialogProps {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    trip: Trip;
    booking?: Booking | null;
    onConfirm: (receiptUrl?: string) => void;
    isProcessing?: boolean;
}

/**
 * @component BookingPaymentDialog
 * @description [SC-639-STERILIZED] Using FinancialLogic SSOT.
 * [UPDATE]: Replaced payment instructions with receipt image upload.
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
    const { user } = useUser();

    // --- Receipt Upload State ---
    const [receiptFile, setReceiptFile] = useState<File | null>(null);
    const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const carrierProfileRef = useMemo(() => {
        if (!firestore || !trip.carrierId) return null;
        return doc(firestore, 'users', trip.carrierId);
    }, [firestore, trip.carrierId]);

    const { data: carrierProfile } = useDoc<UserProfile>(carrierProfileRef);

    const { totalAmount, depositAmount, remainingAmount, currency, depositPercentage } = useMemo(() => {
        const total = booking?.totalPrice || (trip.price || 0) * (booking?.seats || 1);
        const depositPerc = trip.depositPercentage || 20;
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

    // --- Handle file selection ---
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate type & size (max 5MB)
        if (!file.type.startsWith('image/')) {
            toast({ variant: 'destructive', title: 'نوع الملف غير مدعوم', description: 'يرجى اختيار صورة فقط (JPG, PNG, ...)' });
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast({ variant: 'destructive', title: 'الصورة كبيرة جداً', description: 'الحد الأقصى لحجم الصورة هو 5MB' });
            return;
        }

        setReceiptFile(file);
        setReceiptPreview(URL.createObjectURL(file));
    };

    const handleRemoveReceipt = () => {
        setReceiptFile(null);
        setReceiptPreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    // --- Upload receipt & confirm ---
    const handleSubmit = async () => {
        if (!receiptFile) {
            toast({ variant: 'destructive', title: 'صورة الوصل مطلوبة', description: 'يرجى إرفاق صورة إيصال الدفع قبل التأكيد.' });
            return;
        }

        try {
            setIsUploading(true);
            const storage = getStorage();
            const storageRef = ref(storage, `payment-receipts/${user?.uid}/${Date.now()}-${receiptFile.name}`);
            await uploadBytes(storageRef, receiptFile);
            const downloadURL = await getDownloadURL(storageRef);
            onConfirm(downloadURL);
        } catch (error) {
            console.error('[PaymentDialog] Upload failed:', error);
            toast({ variant: 'destructive', title: 'فشل رفع الصورة', description: 'حدث خطأ أثناء رفع صورة الوصل. حاول مجدداً.' });
        } finally {
            setIsUploading(false);
        }
    };

    const isBusy = isProcessing || isUploading;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !isBusy && onOpenChange(open)}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{t('completeBookingTitle')}</DialogTitle>
                    <DialogDescription>
                        {t('completeBookingDesc')}
                    </DialogDescription>
                </DialogHeader>

                <ScrollArea className="max-h-[60vh] p-1 pr-4">
                    <div className="space-y-6">

                        {/* 1. Financial Summary */}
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

                        {/* 2. Receipt Upload — بدل قسم طريقة الدفع القديم */}
                        <div className="space-y-3">
                            <h3 className="font-semibold text-sm flex items-center gap-2">
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs">2</span>
                                صورة إيصال الدفع
                            </h3>

                            {/* Upload Area */}
                            {!receiptPreview ? (
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="w-full border-2 border-dashed border-muted-foreground/30 rounded-lg p-8 flex flex-col items-center gap-3 hover:border-primary/50 hover:bg-muted/30 transition-colors"
                                >
                                    <ImagePlus className="h-10 w-10 text-muted-foreground/50" />
                                    <div className="text-center">
                                        <p className="text-sm font-medium">اضغط لرفع صورة الوصل</p>
                                        <p className="text-xs text-muted-foreground mt-1">JPG, PNG — الحد الأقصى 5MB</p>
                                    </div>
                                </button>
                            ) : (
                                // Preview
                                <div className="relative rounded-lg overflow-hidden border">
                                    <img
                                        src={receiptPreview}
                                        alt="صورة الوصل"
                                        className="w-full max-h-56 object-contain bg-muted/30"
                                    />
                                    {/* Remove button */}
                                    <button
                                        type="button"
                                        onClick={handleRemoveReceipt}
                                        className="absolute top-2 left-2 bg-destructive text-destructive-foreground rounded-full p-1 hover:opacity-90 transition-opacity"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                    {/* Success badge */}
                                    <div className="absolute bottom-2 right-2 bg-green-600/90 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                                        <CheckCircle2 className="h-3 w-3" />
                                        تم اختيار الصورة
                                    </div>
                                </div>
                            )}

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleFileChange}
                            />
                        </div>

                        {/* 3. Passenger Details READ-ONLY */}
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
                        disabled={isBusy}
                    >
                        {t('cancel')}
                    </Button>
                    <Button
                        type="submit"
                        onClick={handleSubmit}
                        disabled={isBusy || !receiptFile}
                        className="w-full sm:w-auto min-w-[180px]"
                    >
                        {isBusy ? (
                            <>
                                <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                                {isUploading ? 'جاري رفع الوصل...' : t('confirming')}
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