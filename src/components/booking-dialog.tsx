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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl'; // [CMD-358] Injection
import type { Trip, PassengerDetails } from '@/lib/data';
import { Send, Loader2, UserCircle, Globe, CreditCard, ShieldCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';

interface BookingDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  trip: Trip;
  seatCount: number;
  onConfirm: (passengers: PassengerDetails[]) => Promise<void>;
}

/**
 * @file src/components/booking-dialog.tsx
 * @description SOVEREIGN BOOKING DIALOG [STERILIZED CMD-358]
 * Unified Passenger Data Entry with i18n support.
 */
export function BookingDialog({ 
  isOpen, 
  onOpenChange, 
  trip, 
  seatCount, 
  onConfirm, 
}: BookingDialogProps) {
    const { toast } = useToast();
    const t = useTranslations('bookingDialog'); // [CMD-358] Injection
    const [passengers, setPassengers] = useState<PassengerDetails[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isAgreed, setIsAgreed] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setPassengers(Array.from({ length: seatCount }, () => ({ 
                name: '', 
                nationality: '', 
                documentNumber: '', 
                type: 'adult' 
            })));
            setIsAgreed(false);
        }
    }, [isOpen, seatCount]);

    const handlePassengerChange = (index: number, field: keyof PassengerDetails, value: string) => {
        setPassengers(prev => {
            const newPassengers = [...prev];
            newPassengers[index] = { ...newPassengers[index], [field]: value as any }; 
            return newPassengers;
        });
    };

    const handleSubmit = async () => {
        const isValid = passengers.every(p => 
            p.name.trim().length > 5 && 
            p.nationality.trim() !== '' && 
            p.documentNumber.trim().length > 4
        );

        if (!isValid) {
            toast({
                variant: 'destructive',
                title: t('errors.incompleteDataTitle') || 'بيانات غير مكتملة أو غير دقيقة',
                description: t('errors.incompleteDataDesc') || 'يرجى كتابة الأسماء الكاملة (كما في الجواز) وأرقام الوثائق بشكل صحيح.',
            });
            return;
        }

        setIsSubmitting(true);
        try {
            await onConfirm(passengers);
        } catch (error) {
            setIsSubmitting(false);
        }
    };
    
    return (
        <Dialog open={isOpen} onOpenChange={(open) => !isSubmitting && onOpenChange(open)}>
            <DialogContent className="sm:max-w-[500px] border-primary/20">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-primary text-xl">
                        <UserCircle className="h-6 w-6" />
                        <span>{t('title') || 'توثيق بيانات المسافرين'}</span>
                    </DialogTitle>
                    <DialogDescription className="text-muted-foreground">
                        {t('description', { count: seatCount, origin: trip.origin, dest: trip.destination }) || `حجز ${seatCount} مقاعد لرحلة ${trip.origin} - ${trip.destination}.`}
                    </DialogDescription>
                </DialogHeader>
                
                <ScrollArea className="max-h-[55vh] pr-4" dir="rtl">
                    <div className="space-y-6 py-2">
                        {passengers.map((passenger, index) => (
                        <div key={index} className="p-4 border rounded-xl space-y-4 bg-secondary/30 border-primary/10">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-black uppercase text-primary tracking-widest bg-primary/10 px-2 py-1 rounded">
                                    {t('form.passengerLabel', { index: index + 1 }) || `راكب #${index + 1}`}
                                </span>
                            </div>
                            
                            <div className="space-y-2">
                                <Label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                                    {t('form.fullName') || 'الاسم الكامل (كما في جواز السفر)'}
                                </Label>
                                <Input
                                    placeholder={t('form.fullNamePlaceholder') || 'الاسم الثلاثي أو الرباعي'}
                                    value={passenger.name}
                                    onChange={(e) => handlePassengerChange(index, 'name', e.target.value)}
                                    disabled={isSubmitting}
                                    className="bg-background border-primary/10"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                                        <Globe className="h-3 w-3" /> {t('form.nationality') || 'الجنسية'}
                                    </Label>
                                    <Input
                                        placeholder={t('form.nationalityPlaceholder') || 'مثال: أردني'}
                                        value={passenger.nationality}
                                        onChange={(e) => handlePassengerChange(index, 'nationality', e.target.value)}
                                        disabled={isSubmitting}
                                        className="bg-background border-primary/10"
                                    />
                                </div>
                                 <div className="space-y-2">
                                    <Label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                                        <CreditCard className="h-3 w-3" /> {t('form.documentNumber') || 'رقم الجواز/الهوية'}
                                    </Label>
                                    <Input
                                        placeholder={t('form.documentNumberPlaceholder') || 'أدخل رقم الوثيقة'}
                                        value={passenger.documentNumber}
                                        onChange={(e) => handlePassengerChange(index, 'documentNumber', e.target.value)}
                                        disabled={isSubmitting}
                                        className="bg-background border-primary/10 font-mono"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-[11px] font-bold text-muted-foreground">{t('form.ageGroup') || 'الفئة العمرية'}</Label>
                                <Select 
                                    onValueChange={(val) => handlePassengerChange(index, 'type', val)} 
                                    defaultValue={passenger.type}
                                    disabled={isSubmitting}
                                >
                                    <SelectTrigger className="bg-background border-primary/10">
                                        <SelectValue placeholder={t('form.ageGroupPlaceholder') || 'اختر الفئة'} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="adult">{t('form.ageGroups.adult') || 'بالغ (أكبر من 12 سنة)'}</SelectItem>
                                        <SelectItem value="minor">{t('form.ageGroups.minor') || 'قاصر (2 - 12 سنة)'}</SelectItem>
                                        <SelectItem value="infant">{t('form.ageGroups.infant') || 'رضيع (أقل من سنتين)'}</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        ))}
                    </div>
                </ScrollArea>
                 
                <div className="p-3 bg-muted/40 rounded-lg border border-dashed border-primary/20 mt-4">
                   <p className="text-[10px] text-muted-foreground leading-relaxed">
                      <span className="font-bold text-primary block mb-1">{t('form.carrierTerms') || 'شروط الناقل:'}</span>
                      {trip.conditions || t('form.noTerms') || 'لا توجد شروط إضافية معلنة من الناقل لهذه الرحلة.'}
                   </p>
                </div>

                <div className="flex items-start gap-2 mt-4">
                   <Checkbox 
                     id="agreement" 
                     checked={isAgreed}
                     onCheckedChange={(checked) => setIsAgreed(checked as boolean)}
                     disabled={isSubmitting}
                     className="mt-1"
                   />
                   <label htmlFor="agreement" className="text-xs text-muted-foreground cursor-pointer select-none leading-normal">
                      {t('form.agreementText') || 'أقر بصحة البيانات المدخلة ومطابقتها للوثائق الرسمية، وأوافق على شروط الناقل والرحلة.'}
                   </label>
                </div>
                
                <DialogFooter className="gap-2 sm:gap-0 mt-6 pt-4 border-t border-primary/5">
                    <Button 
                        variant="ghost" 
                        onClick={() => onOpenChange(false)} 
                        disabled={isSubmitting}
                        className="text-muted-foreground"
                    >
                        {t('buttons.back') || 'تراجع'}
                    </Button>
                    <Button 
                        onClick={handleSubmit} 
                        disabled={isSubmitting || !isAgreed}
                        className="min-w-[160px] font-bold shadow-lg"
                    >
                        {isSubmitting ? (
                            <><Loader2 className="ml-2 h-4 w-4 animate-spin" /> {t('buttons.submitting') || 'جاري التوثيق...'}</>
                        ) : (
                            <><ShieldCheck className="ml-2 h-4 w-4" /> {t('buttons.confirm') || 'تأكيد وإرسال'}</>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
