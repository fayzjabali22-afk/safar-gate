'use client';

import { useState, useCallback } from 'react';
import { useFunctions } from '@/firebase';
import { httpsCallable } from 'firebase/functions';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Coins, Loader2, Landmark, CheckCircle2, ArrowUpRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { triggerHaptic } from '@/lib/utils';

interface WithdrawalDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  availableBalance: number;
  currency: string;
}

/**
 * @component WithdrawalDialog
 * @description THE REINFORCED FINANCIAL EXIT (STERILIZED - SC-853)
 * Protocol 30: Cloud-First enforcement for payouts.
 * Protocol 16: Sterilized handlers.
 */
export function WithdrawalDialog({ isOpen, onOpenChange, availableBalance, currency }: WithdrawalDialogProps) {
  const functions = useFunctions();
  const { toast } = useToast();
  const [amount, setAmount] = useState<string>('');
  const [method, setMethod] = useState<string>('CLIQ');
  const [details, setDetails] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!functions) return;

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount < 1) {
        toast({ variant: 'destructive', title: 'مبلغ غير صالح', description: 'الحد الأدنى للسحب هو 1.00.' });
        return;
    }

    if (numAmount > availableBalance) {
        toast({ variant: 'destructive', title: 'رصيد غير كافٍ', description: 'لا يمكنك سحب مبلغ أكبر من رصيدك المتاح.' });
        return;
    }

    if (!details.trim()) {
        toast({ variant: 'destructive', title: 'بيانات ناقصة', description: 'يرجى تزويدنا بتفاصيل الحساب أو رقم المحفظة.' });
        return;
    }

    setIsSubmitting(true);
    try {
      const requestPayout = httpsCallable(functions, 'requestAgentPayout');
      await requestPayout({
        amount: numAmount,
        method,
        paymentDetails: details
      });

      triggerHaptic('success');
      toast({ title: 'تم تقديم طلب السحب ✅', description: 'سيتم مراجعة طلبك من قبل الخزينة وتحويل المبلغ قريباً.' });
      onOpenChange(false);
      setAmount('');
      setDetails('');
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'فشل الطلب', description: error.message || 'حدث خلل في معالجة الطلب.' });
    } finally {
      setIsSubmitting(false);
    }
  }, [functions, amount, method, details, availableBalance, onOpenChange, toast]);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border-2 border-primary/20 rounded-[2.5rem]" dir="rtl">
        <DialogHeader className="text-center">
          <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-2 border border-primary/20">
            <Coins className="h-8 w-8 text-primary animate-pulse" />
          </div>
          <DialogTitle className="text-2xl font-black tracking-tight text-foreground">طلب سحب مستحقات</DialogTitle>
          <DialogDescription className="text-xs font-bold text-muted-foreground">
            حول أرباحك الميدانية إلى سيولة نقدية عبر القنوات المعتمدة.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest px-1 flex justify-between">
                <span>مبلغ السحب ({currency})</span>
                <span className="text-emerald-500">متاح: {availableBalance.toFixed(2)}</span>
              </Label>
              <Input
                type="number"
                step="0.01"
                placeholder="0.00"
                className="text-center text-3xl font-black h-16 bg-muted/20 border-primary/10 rounded-2xl"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest px-1">طريقة استلام الجباية</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button 
                    type="button" 
                    variant={method === 'CLIQ' ? 'default' : 'outline'} 
                    className="h-12 rounded-xl font-bold"
                    onClick={() => setMethod('CLIQ')}
                >
                    محفظة / CliQ
                </Button>
                <Button 
                    type="button" 
                    variant={method === 'BANK' ? 'default' : 'outline'} 
                    className="h-12 rounded-xl font-bold"
                    onClick={() => setMethod('BANK')}
                >
                    تحويل بنكي
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest px-1">بيانات الحساب / الرقم</Label>
              <Textarea
                placeholder="أدخل رقم المحفظة أو بيانات الحساب البنكي كاملة..."
                className="bg-muted/20 border-primary/10 resize-none h-24 rounded-2xl text-xs font-medium"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                disabled={isSubmitting}
              />
            </div>
          </div>

          <DialogFooter>
            <Button 
                type="submit" 
                className="w-full h-14 text-lg font-black gap-2 shadow-2xl rounded-2xl active:scale-95 transition-transform" 
                disabled={isSubmitting || !amount || !details}
            >
              {isSubmitting ? <Loader2 className="h-6 w-6 animate-spin" /> : <><ArrowUpRight className="h-6 w-6" /> تأكيد طلب السحب</>}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
