'use client';

/**
 * @file src/components/booking/booking-summary-sheet.tsx
 * @description SOVEREIGN BOOKING SUMMARY [STERILIZED CMD-359]
 * Features:
 * - [CMD-359] i18n Injection: Integrated next-intl with resilient fallbacks.
 * - [PROTOCOL 16] Sterilization: Rejected conflicting financial logic (Zero Invoice protected).
 * - [PROTOCOL 88] SSOT: Using full Trip object for precision.
 */

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Loader2, Receipt, ShieldCheck, Ticket } from "lucide-react";
import { useCountryPricing } from "@/hooks/use-country-pricing";
import { useTranslations } from "next-intl";
import type { Trip } from "@/lib/data";
import { getCityName } from "@/lib/constants";

interface BookingSummaryProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  trip: Trip;
  countryCode?: string; // Default 'JO'
}

export function BookingSummarySheet({ isOpen, onClose, onConfirm, trip, countryCode = 'JO' }: BookingSummaryProps) {
  const t = useTranslations('booking');
  
  // استخدام المجس الذكي لجلب الأسعار الحية
  const { rule } = useCountryPricing(countryCode);

  const calculateTotal = () => {
    if (!rule) return 0;
    // السيادة للمنطق الصفري الحالي - منع لغم حمزة المالي
    const total = rule.travelerBookingFee - rule.travelerDiscount;
    return total > 0 ? total : 0;
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="bottom" className="rounded-t-xl px-6 pb-8 pt-4 h-auto max-h-[90vh]">
        <div className="mx-auto w-12 h-1.5 bg-gray-200 rounded-full mb-6" />
        
        <SheetHeader className="text-right mb-6">
          <SheetTitle className="flex items-center gap-2 text-xl text-primary font-black">
            <Receipt className="w-5 h-5 text-primary" />
            {t('summaryTitle') || 'ملخص الحجز المالي'}
          </SheetTitle>
          <SheetDescription>
            {t('summaryDescription') || 'يرجى مراجعة تفاصيل الفاتورة قبل تأكيد المقعد.'}
          </SheetDescription>
        </SheetHeader>

        {!rule ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : rule ? (
          <div className="space-y-6">
            {/* تفاصيل الرحلة - SSOT Integration */}
            <div className="bg-muted/30 p-4 rounded-lg border border-primary/10 space-y-2">
                <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{t('routeLabel') || 'الرحلة:'}</span>
                    <span className="font-bold text-foreground">{getCityName(trip.origin)} ⬅ {getCityName(trip.destination)}</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{t('carrierLabel') || 'الناقل:'}</span>
                    <span className="font-bold text-foreground">{trip.carrierName || 'الناقل'}</span>
                </div>
            </div>

            {/* الفاتورة الصفرية - The Zero Invoice Logic */}
            <div className="space-y-3">
                <div className="flex justify-between items-center text-muted-foreground">
                    <span>{t('platformFeeLabel') || 'رسوم خدمة المنصة'}</span>
                    <span className="font-mono line-through opacity-50">
                        {rule.travelerBookingFee.toFixed(2)} {rule.currency}
                    </span>
                </div>
                
                <div className="flex justify-between items-center text-emerald-500 font-bold bg-emerald-500/10 p-2 rounded">
                    <span className="flex items-center gap-1"><Ticket className="w-4 h-4" /> {t('promoDiscountLabel') || 'خصم الفترة الترويجية'}</span>
                    <span className="font-mono">
                        -{rule.travelerDiscount.toFixed(2)} {rule.currency}
                    </span>
                </div>

                <Separator className="my-2 opacity-20" />

                <div className="flex justify-between items-center text-lg font-black text-foreground">
                    <span>{t('totalPayableLabel') || 'المطلوب دفعه الآن'}</span>
                    <span className="font-mono text-2xl text-primary">
                        {calculateTotal().toFixed(2)} <span className="text-sm font-bold">{rule.currency}</span>
                    </span>
                </div>
            </div>

            {/* رسالة الطمأنة السيادية */}
            <div className="flex items-start gap-2 bg-primary/10 p-3 rounded-md text-xs text-primary">
                <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" />
                <p className="leading-relaxed">
                    {t('assuranceMessage') || 'نحن في فترة الإطلاق التجريبي. لقد تحملت إدارة "سفريات" كافة الرسوم عنك. استمتع برحلتك!'}
                </p>
            </div>

            <SheetFooter className="mt-4">
                <Button onClick={onConfirm} className="w-full h-12 text-lg font-black bg-primary text-primary-foreground hover:bg-primary/90 shadow-xl active:scale-95 transition-transform">
                    {t('confirmButton') || 'تأكيد الحجز المجاني ✅'}
                </Button>
            </SheetFooter>
          </div>
        ) : (
            <div className="text-center text-destructive p-4 border border-destructive/20 rounded-lg">
                {t('pricingError') || 'خطأ في تحميل بيانات التسعير'}
            </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
