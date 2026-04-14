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
import { Send, Loader2, CreditCard, Banknote, Clipboard, Info, Wallet as WalletIcon, Landmark, ShieldCheck } from 'lucide-react';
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
 * @description THE REINFORCED SOVEREIGN VAULT (V20.0 - LUXURY RECONSTRUCTION)
 * High-end financial handshake UI with deep burgundy backdrop and gold highlights.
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
            currency: booking?.currency || trip.currency || 'JOD',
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
            <DialogContent className="sm:max-w-xl rounded-[3rem] border-2 border-primary/20 bg-card/95 backdrop-blur-3xl shadow-[0_0_100px_rgba(0,0,0,0.8)] overflow-hidden p-0">
                
                {/* Visual Accent */}
                <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-primary/10 via-primary to-primary/10" />

                <DialogHeader className="p-8 pb-4 text-center">
                    <div className="mx-auto bg-primary/10 w-20 h-20 rounded-[1.5rem] flex items-center justify-center mb-4 border border-primary/20 shadow-inner">
                        <Banknote className="h-10 w-10 text-primary animate-pulse" />
                    </div>
                    <DialogTitle className="text-3xl font-black tracking-tighter text-white italic uppercase">إتمام المصافحة المالية</DialogTitle>
                    <DialogDescription className="font-bold text-xs text-muted-foreground mt-2 uppercase tracking-widest">
                        Security Protocol: Unified Deposit Verification
                    </DialogDescription>
                </DialogHeader>
                
                <ScrollArea className="max-h-[65vh] px-8 pb-8">
                    <div className="space-y-8 pt-2">
                        
                        {/* 1. Final Invoice Artery */}
                        <div className="space-y-4">
                            <h3 className="font-black text-[10px] uppercase text-primary tracking-[0.3em] flex items-center gap-3">
                                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary text-black text-[12px]">01</span>
                                الفاتورة السيادية المعتمدة
                            </h3>
                            <Card className="bg-black/40 border-primary/10 rounded-[2rem] shadow-2xl overflow-hidden">
                                <CardContent className="p-6 space-y-4">
                                    <div className="flex justify-between items-center text-muted-foreground font-bold text-xs uppercase">
                                        <span>إجمالي قيمة الحجز ({booking?.seats || 1} مقعد)</span>
                                        <span className="font-mono">{totalAmount.toFixed(2)} {currency}</span>
                                    </div>
                                    <Separator className="bg-white/5" />
                                    <div className="flex justify-between items-center py-2">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-primary/10 rounded-xl"><CreditCard className="h-6 w-6 text-primary" /></div>
                                            <span className="font-black text-xl text-white italic">العربون المطلوب ({depositPercentage}%)</span>
                                        </div>
                                        <span className="text-3xl font-black text-primary tracking-tighter">{depositAmount.toFixed(2)} {currency}</span>
                                    </div>
                                    <div className="flex justify-between items-center p-3 bg-white/5 rounded-2xl border border-white/5">
                                        <span className="text-[10px] font-black text-muted-foreground uppercase flex items-center gap-2">
                                            <ShieldCheck className="h-4 w-4 text-emerald-500" />
                                            المتبقي عند الركوب (كاش):
                                        </span>
                                        <span className="font-black text-base text-foreground">{remainingAmount.toFixed(2)} {currency}</span>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* 2. Wallet Selection Matrix */}
                        <div className="space-y-4">
                             <h3 className="font-black text-[10px] uppercase text-primary tracking-[0.3em] flex items-center gap-3">
                                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary text-black text-[12px]">02</span>
                                اختر قناة التحويل المعتمدة
                            </h3>
                            <div className="grid gap-3">
                                {paymentWallets.length > 0 ? paymentWallets.map((w: PaymentWallet) => (
                                    <div key={w.id} className="flex items-center justify-between p-5 bg-white/5 border border-white/10 rounded-[2rem] group hover:border-primary/40 transition-all shadow-xl hover:shadow-primary/5 active:scale-[0.98]">
                                        <div className="flex items-center gap-4">
                                            <div className="p-3 bg-black rounded-2xl border border-white/5 group-hover:bg-primary/10 transition-colors">
                                                {w.type === 'bank' ? <Landmark className="h-6 w-6 text-blue-400" /> : w.type === 'card' ? <CreditCard className="h-6 w-6 text-orange-400" /> : <WalletIcon className="h-6 w-6 text-emerald-400" />}
                                            </div>
                                            <div className="text-right">
                                                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{w.provider}</p>
                                                <p className="text-xl font-mono font-black text-white mt-1 leading-none tracking-tighter">{w.accountNumber}</p>
                                                <p className="text-[9px] font-bold text-primary/60 mt-1.5 flex items-center gap-1">
                                                    <ShieldCheck className="h-3 w-3" /> بصمة المستلم: {w.holderName}
                                                </p>
                                            </div>
                                        </div>
                                        <Button size="icon" variant="ghost" className="rounded-xl h-12 w-12 hover:bg-primary hover:text-black text-primary transition-all" onClick={() => handleCopy(w.accountNumber)}>
                                            <Clipboard className="h-5 w-5" />
                                        </Button>
                                    </div>
                                )) : (
                                    <div className="p-10 border-2 border-dashed border-white/10 rounded-[2.5rem] text-center bg-white/5 opacity-40">
                                        <p className="text-xs font-black uppercase tracking-widest">No Digital Wallets Registered</p>
                                        <p className="text-[10px] font-bold mt-2">يرجى التنسيق مع القائد للدفع نقداً عند الالتقاء.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                        
                         <Alert className="bg-primary/5 border-primary/20 rounded-[2rem] p-6">
                            <Info className="h-5 w-5 text-primary" />
                            <div className="mr-2">
                                <AlertTitle className="font-black text-xs text-primary uppercase tracking-widest mb-1">ميثاق الأمان المالي</AlertTitle>
                                <AlertDescription className="text-[10px] font-bold text-muted-foreground leading-relaxed">
                                    بالضغط على الزر، أنت تبرئ ذمة الوسيط وتقرُّ بأنك أتممت التحويل الفعلي للقائد. سيتم توليد بصمة السند الموحد فوراً وتشميع التذكرة رقمياً.
                                </AlertDescription>
                            </div>
                        </Alert>
                    </div>
                </ScrollArea>
                
                <DialogFooter className="gap-4 p-8 pt-4 bg-black/20 border-t border-white/5">
                    <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isProcessing} className="font-black text-xs uppercase tracking-widest h-14 rounded-2xl px-8 hover:bg-white/5">تراجع</Button>
                    <Button 
                        onClick={onConfirm} 
                        disabled={isProcessing}
                        className="flex-1 h-16 rounded-[1.5rem] font-black text-xl shadow-[0_15px_50px_rgba(190,174,119,0.3)] hover:scale-[1.02] transition-all"
                    >
                        {isProcessing ? <Loader2 className="animate-spin h-6 w-6" /> : <><ShieldCheck className="ml-3 h-6 w-6" /> أكدتُ التحويل والختم ✓</>}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
