'use client';

/**
 * @file src/components/booking-dialog.tsx
 * @description SOVEREIGN BOOKING DIALOG [STERILIZED CMD-358]
 * Unified Passenger Data Entry with i18n support and strict validation.
 * Protocol 14: Rejected UI-breaking RadioGroup, kept Select for CSS Freeze.
 * Protocol 16: Aligned translation keys with Hamza's dictionary.
 */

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
import { useTranslations } from 'next-intl';
import type { Trip, PassengerDetails } from '@/lib/data';
import { Send, Loader2, UserCircle, Globe, CreditCard } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';

interface BookingDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  trip: Trip;
  seatCount: number;
  onConfirm: (passengers: PassengerDetails[]) => Promise<void>;
}

export function BookingDialog({ 
  isOpen, 
  onOpenChange, 
  trip, 
  seatCount, 
  onConfirm, 
}: BookingDialogProps) {
    const { toast } = useToast();
    const t = useTranslations('bookingDialog');
    const [passengers, setPassengers] = useState<PassengerDetails[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isAgreed, setIsAgreed] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setPassengers(Array.from({ length: seatCount }, () => ({ 
                name: '', nationality: '', documentNumber: '', type: 'adult' 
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
            p.name.trim().length > 5 && p.nationality.trim() !== '' && p.documentNumber.trim().length > 4
        );

        if (!isValid) {
            toast({
                variant: 'destructive',
                title: t('errors.incompleteTitle') || 'بيانات غير مكتملة',
                description: t('errors.incompleteDescription') || 'الرجاء إدخال كافة البيانات المطلوبة لكل راكب (الاسم، الجنسية، رقم الوثيقة).',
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
                        <span>{t('title') || 'تأكيد الحجز: تفاصيل الركاب'}</span>
                    </DialogTitle>
                    <DialogDescription className="text-muted-foreground">
                        {t('description', { seats: seatCount, origin: trip.origin, destination: trip.destination }) || `أنت على وشك حجز ${seatCount} مقعد(مقاعد) لرحلة ${trip.origin} - ${trip.destination}.`}
                    </DialogDescription>
                </DialogHeader>
                
                <ScrollArea className="max-h-[55vh] pr-4" dir="rtl">
                    <div className="space-y-6 py-2">
                        {passengers.map((passenger, index) => (
                        <div key={index} className="p-4 border rounded-xl space-y-4 bg-secondary/30 border-primary/10">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-black uppercase text-primary tracking-widest bg-primary/10 px-2 py-1 rounded">
                                    {t('passenger') || 'الراكب'} {index + 1}
                                </span>
                            </div>
                            
                            <div className="space-y-2">
                                <Label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                                    {t('fullName') || 'الاسم الكامل (كما في الوثيقة)'}
                                </Label>
                                <Input 
                                    placeholder={t('fullNamePlaceholder') || 'أدخل الاسم الكامل'} 
                                    value={passenger.name} 
                                    onChange={(e) => handlePassengerChange(index, 'name', e.target.value)} 
                                    disabled={isSubmitting} 
                                    className="bg-background border-primary/10" 
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1"><Globe className="h-3 w-3" /> {t('nationality') || 'الجنسية'}</Label>
                                    <Input 
                                        placeholder={t('nationalityPlaceholder') || 'مثال: أردني'} 
                                        value={passenger.nationality} 
                                        onChange={(e) => handlePassengerChange(index, 'nationality', e.target.value)} 
                                        disabled={isSubmitting} 
                                        className="bg-background border-primary/10" 
                                    />
                                </div>
                                 <div className="space-y-2">
                                    <Label className="text-[11px] font-bold text-muted-foreground flex items-center gap-1"><CreditCard className="h-3 w-3" /> {t('documentNumber') || 'رقم جواز السفر/الهوية'}</Label>
                                    <Input 
                                        placeholder={t('documentPlaceholder') || 'أدخل رقم الوثيقة'} 
                                        value={passenger.documentNumber} 
                                        onChange={(e) => handlePassengerChange(index, 'documentNumber', e.target.value)} 
                                        disabled={isSubmitting} 
                                        className="bg-background border-primary/10 font-mono" 
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-[11px] font-bold text-muted-foreground">{t('passengerType') || 'نوع الراكب'}</Label>
                                <Select onValueChange={(val) => handlePassengerChange(index, 'type', val)} defaultValue={passenger.type} disabled={isSubmitting}>
                                    <SelectTrigger className="bg-background border-primary/10"><SelectValue placeholder="اختر الفئة" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="adult">{t('types.adult') || 'بالغ'}</SelectItem>
                                        <SelectItem value="minor">{t('types.minor') || 'قاصر'}</SelectItem>
                                        <SelectItem value="infant">{t('types.infant') || 'رضيع'}</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        ))}
                    </div>
                </ScrollArea>
                 
                <div className="p-3 bg-muted/40 rounded-lg border border-dashed border-primary/20 mt-4">
                   <p className="text-[10px] text-muted-foreground leading-relaxed">
                      <span className="font-bold text-primary block mb-1">{t('conditionsTitle') || 'شروط الناقل والرحلة:'}</span>
                      {trip.conditions || t('noConditions') || "لا توجد شروط إضافية معلنة من الناقل."}
                   </p>
                </div>

                <div className="flex items-start gap-2 mt-4">
                   <Checkbox id="agreement" checked={isAgreed} onCheckedChange={(checked) => setIsAgreed(checked as boolean)} disabled={isSubmitting} className="mt-1" />
                   <label htmlFor="agreement" className="text-xs text-muted-foreground cursor-pointer select-none">
                      {t('agreement') || 'أقر بأنني قرأت ووافقت على شروط الرحلة أعلاه.'}
                   </label>
                </div>
                
                <DialogFooter className="gap-2 mt-6 pt-4 border-t border-primary/5">
                    <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={isSubmitting} className="text-muted-foreground">{t('cancel') || 'إلغاء'}</Button>
                    <Button onClick={handleSubmit} disabled={isSubmitting || !isAgreed} className="min-w-[160px] font-bold shadow-lg">
                        {isSubmitting ? <><Loader2 className="ml-2 h-4 w-4 animate-spin" /> {t('sending') || 'جاري الإرسال...'}</> : <><Send className="ml-2 h-4 w-4" /> {t('submit') || 'إرسال الطلب للناقل'}</>}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}