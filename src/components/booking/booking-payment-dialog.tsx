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
import type { Trip, Booking, PaymentWallet } from '@/lib/data';
import { Send, Loader2, CreditCard, Banknote, Clipboard, Info, Wallet as WalletIcon, Landmark } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { FinancialLogic } from '@/lib/financial-logic';
import { triggerHaptic } from '@/lib/utils';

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
 * @description THE REINFORCED PAYMENT HANDSHAKE (STERILIZED - V2.0 - SCR-063)
 * [SCR-063]: Displays Carrier Wallet Snapshot from Booking record.
 * Protocol 16: Sterilized. Protocol 13: Native-Simulation interactions.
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

    // [SCR-063]: Source of truth is the snapshot in the booking record
    const paymentWallets = booking?.paymentSnapshot || [];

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

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        toast({ title: 'تم نسخ رقم الحساب/المحفظة ✅' });
        triggerHaptic('success');
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !isProcessing && onOpenChange(open)}>
            <DialogContent className="sm:max-w-lg rounded-[2.5rem] border-2 border-primary/20">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-black tracking-tighter">إتمام الحجز السيادي</DialogTitle>
                    <DialogDescription className="font-bold text-xs">
                        يرجى تحويل العربون لإحدى محافظ الناقل المعتمدة بالأسفل.
                    </DialogDescription>
                </DialogHeader>
                
                <ScrollArea className="max-h-[60vh] p-1 pr-4">
                    <div className="space-y-6">
                        
                        {/* Financial Summary */}
                        <div className="space-y-3">
                            <h3 className="font-black text-[10px] uppercase text-primary tracking-widest flex items-center gap-2">
                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-black">1</span>
                                الفاتورة النهائية المعتمدة
                            </h3>
                            <Card className="bg-muted/30 border-primary/10 rounded-2xl shadow-inner">
                                <CardContent className="p-5 space-y-3 text-sm">
                                    <div className="flex justify-between text-muted-foreground font-bold">
                                        <span>إجمالي الرحلة ({booking?.seats || 1} مقعد)</span>
                                        <span>{totalAmount.toFixed(2)} {currency}</span>
                                    </div>
                                    <Separator className="opacity-10" />
                                    <div className="flex justify-between font-black text-xl text-foreground">
                                        <span className="flex items-center gap-2">
                                            <CreditCard className="h-5 w-5 text-primary" />
                                            العربون المطلوب ({depositPercentage}%)
                                        </span>
                                        <span className="text-primary">{depositAmount.toFixed(2)} {currency}</span>
                                    </div>
                                    <div className="flex justify-between text-muted-foreground text-[10px] font-black uppercase pt-1">
                                        <span className="flex items-center gap-1">
                                            <Banknote className="h-3 w-3" />
                                            المتبقي عند الركوب:
                                        </span>
                                        <span>{remainingAmount.toFixed(2)} {currency}</span>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Payment Matrix */}
                        <div className="space-y-3">
                             <h3 className="font-black text-[10px] uppercase text-primary tracking-widest flex items-center gap-2">
                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-black">2</span>
                                اختر محفظة القائد للتحويل
                            </h3>
                            <div className="grid gap-2">
                                {paymentWallets.length > 0 ? paymentWallets.map((w: PaymentWallet) => (
                                    <div key={w.id} className="flex items-center justify-between p-4 bg-background border border-primary/10 rounded-2xl group hover:border-primary/30 transition-all shadow-sm">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-primary/5 rounded-xl">
                                                {w.type === 'bank' ? <Landmark className="h-5 w-5 text-blue-500" /> : w.type === 'card' ? <CreditCard className="h-5 w-5 text-orange-500" /> : <WalletIcon className="h-5 w-5 text-emerald-500" />}
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs font-black">{w.provider}</p>
                                                <p className="text-sm font-mono font-black text-primary">{w.accountNumber}</p>
                                                <p className="text-[9px] font-bold text-muted-foreground italic">باسم: {w.holderName}</p>
                                            </div>
                                        </div>
                                        <Button size="icon" variant="ghost" className="rounded-full hover:bg-primary/10 text-primary" onClick={() => handleCopy(w.accountNumber)}>
                                            <Clipboard className="h-4 w-4" />
                                        </Button>
                                    </div>
                                )) : (
                                    <div className="p-6 border-2 border-dashed border-primary/10 rounded-2xl text-center">
                                        <p className="text-xs font-bold text-muted-foreground">الناقل يطلب التواصل المباشر لتنسيق الدفع.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                        
                         <Alert variant="destructive" className="bg-primary/5 border-primary/20 rounded-2xl">
                            <Info className="h-4 w-4 text-primary" />
                            <AlertTitle className="font-black text-[10px] text-primary uppercase">إقرار سيادي</AlertTitle>
                            <AlertDescription className="text-[9px] font-bold text-muted-foreground leading-relaxed">
                                بالضغط على الزر، أنت تقر بأنك قمت بتحويل العربون للناقل بناءً على التعليمات أعلاه. سيتم توليد سند دفع رقمي لمطابقته مع الناقل.
                            </AlertDescription>
                        </Alert>
                    </div>
                </ScrollArea>
                
                <DialogFooter className="gap-3 pt-4">
                    <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isProcessing} className="font-bold">إلغاء</Button>
                    <Button 
                        onClick={onConfirm} 
                        disabled={isProcessing}
                        className="flex-1 h-14 rounded-2xl font-black text-lg shadow-xl"
                    >
                        {isProcessing ? <Loader2 className="animate-spin h-5 w-5" /> : <><Send className="ml-2 h-5 w-5" /> أكدت التحويل ✓</>}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
