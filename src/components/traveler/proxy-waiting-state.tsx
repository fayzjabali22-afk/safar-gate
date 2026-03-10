'use client';

import { MapPin, Loader2, ShieldCheck } from 'lucide-react';
import type { Trip } from '@/lib/data';

/**
 * @component ProxyWaitingState
 * @description THE REINFORCED WAITING ISLAND (STERILIZED - V1.0 - SCR-830)
 * [PROTOCOL 43]: Independent presentational component.
 * Provides clear feedback to the passenger while the captain decides.
 * Protocol 16: Sterilized. Protocol 13: PWA Friendly.
 */
export function ProxyWaitingState({ trip }: { trip: Trip }) {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="bg-card border-2 border-dashed border-primary/20 p-8 rounded-[3rem] text-center space-y-6 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                <MapPin className="h-32 w-32" />
            </div>
            
            <div className="bg-primary/10 p-4 rounded-full w-fit mx-auto border border-primary/20">
                <Loader2 className="h-12 w-12 text-primary animate-spin" />
            </div>
            
            <div className="space-y-2">
                <h2 className="text-2xl font-black tracking-tight text-foreground">بانتظار تأكيد الكابتن</h2>
                <p className="text-sm text-muted-foreground font-bold leading-relaxed px-4">
                    أيها المسافر، تمَّ استلام طلبك عبر الوكيل السيادي. نحن الآن بانتظار موافقة الناقل النهائية لإصدار تذكرتك الذكية.
                </p>
            </div>

            <div className="bg-muted/30 p-4 rounded-2xl text-right space-y-2">
                <p className="text-[10px] font-black uppercase text-primary tracking-widest">موجز الرحلة المحجوزة:</p>
                <div className="flex justify-between items-center text-xs font-bold border-b border-white/5 pb-2">
                    <span className="text-muted-foreground">المسار:</span>
                    <span>{trip.origin} ⬅ {trip.destination}</span>
                </div>
                <div className="flex justify-between items-center text-xs font-bold pt-1">
                    <span className="text-muted-foreground">تاريخ الانطلاق:</span>
                    <span>{new Date(trip.departureDate).toLocaleDateString('ar-SA')}</span>
                </div>
            </div>

            <p className="text-[10px] text-muted-foreground italic font-medium">
                * سيتم تحديث هذه الشاشة آلياً فور صدور التذكرة. يرجى الاحتفاظ بالرابط.
            </p>
        </div>

        <div className="bg-primary/5 p-4 rounded-3xl border border-primary/10 flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <p className="text-[10px] font-bold text-muted-foreground">طلبك موثق رقمياً ومحمي بختم سفريات السيادي.</p>
        </div>
    </div>
  );
}
