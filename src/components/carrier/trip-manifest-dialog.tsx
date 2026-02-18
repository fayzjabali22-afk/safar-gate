'use client';

import { useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from '@/components/ui/dialog';
import { useCollection, useFirestore, useUser } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { Loader2, Users, ShieldCheck, Fingerprint, Clock, SortAsc, Printer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatTripId, formatBookingId, formatPaxIndex } from '@/lib/formatters';
import type { Booking } from '@/lib/data';
import { ScrollArea } from '../ui/scroll-area';

interface TripManifestDialogProps {
  tripId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * @file src/components/carrier/trip-manifest-dialog.tsx
 * @description SOVEREIGN TRIP MANIFEST [STERILIZED CMD-323]
 * Sterilized Logic: Minimal memory footprint for data flattening.
 * Supports Print engine and Atomic Formatting.
 */
export function TripManifestDialog({ tripId, open, onOpenChange }: TripManifestDialogProps) {
  const firestore = useFirestore();
  const { user } = useUser();
  const [sortMode, setSortMode] = useState<'time' | 'alpha'>('time');

  const bookingsQuery = useMemo(() => {
    if (!open || !tripId || !firestore || !user) return null;
    return query(
        collection(firestore, 'bookings'),
        where('tripId', '==', tripId),
        where('carrierId', '==', user.uid),
        where('status', 'in', ['Confirmed', 'Completed', 'Rated']),
        orderBy('createdAt', 'asc')
      );
  }, [open, tripId, firestore, user]);

  const { data: bookings, isLoading } = useCollection<Booking>(bookingsQuery);

  const handlePrint = () => {
    if (typeof window !== 'undefined') window.print();
  };

  // Sterilized Flattening Logic with Atomic IDs [CMD-321]
  const allPassengers = useMemo(() => {
    if (!bookings) return [];
    
    const flattened = bookings.flatMap(b => 
        (b.passengersDetails || []).map((p, idx) => ({ 
            ...p, 
            bookingId: b.id,
            atomicIndex: formatPaxIndex(idx),
            bookingTime: b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0
        }))
    );

    return sortMode === 'alpha' 
        ? [...flattened].sort((a, b) => a.name.localeCompare(b.name, 'ar'))
        : [...flattened].sort((a, b) => a.bookingTime - b.bookingTime);
  }, [bookings, sortMode]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[85vh] flex flex-col border-primary/20 p-0 overflow-hidden bg-background print:max-h-none print:h-auto print:max-w-none print:border-none print:shadow-none">
        
        {/* PRINT-ONLY LEGAL HEADER [CMD-320] */}
        <div className="hidden print:flex flex-col items-center justify-center p-8 border-b-2 border-black mb-6 text-black">
            <h1 className="text-3xl font-black mb-2">بوابة سفر - كشف الركاب الرسمي</h1>
            <div className="grid grid-cols-2 gap-4 text-sm w-full mt-4" dir="rtl">
                <p><strong>معرّف الرحلة:</strong> {formatTripId(tripId || '')}</p>
                <p><strong>تاريخ الاستخراج:</strong> {new Date().toLocaleString('ar-JO')}</p>
                <p><strong>عدد الركاب:</strong> {allPassengers.length}</p>
                <p><strong>الناقل:</strong> {user?.displayName || 'كابتن سفريات'}</p>
            </div>
        </div>

        <DialogHeader className="p-6 bg-muted/30 border-b border-primary/5 print:hidden">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
                <DialogTitle className='flex items-center gap-2 text-primary font-black text-xl'>
                    <ShieldCheck className='h-6 w-6' /> 
                    <span>كشف الركاب السيادي</span>
                </DialogTitle>
                <DialogDescription className="text-[10px] font-mono opacity-70">
                    MANIFEST • {formatTripId(tripId || '')}
                </DialogDescription>
            </div>
            
            <div className="flex bg-background/50 border rounded-lg p-1 gap-1">
                <Button variant="outline" size="sm" className="h-7 px-2 text-[10px] gap-1" onClick={handlePrint}>
                    <Printer className="h-3 w-3" /> طباعة
                </Button>
                <div className="w-px h-4 bg-border self-center mx-1" />
                <Button variant={sortMode === 'time' ? 'secondary' : 'ghost'} size="sm" className="h-7 px-2 text-[10px]" onClick={() => setSortMode('time')}>
                    <Clock className="h-3 w-3 ml-1" /> زمني
                </Button>
                <Button variant={sortMode === 'alpha' ? 'secondary' : 'ghost'} size="sm" className="h-7 px-2 text-[10px]" onClick={() => setSortMode('alpha')}>
                    <SortAsc className="h-3 w-3 ml-1" /> أبجدي
                </Button>
            </div>
          </div>
        </DialogHeader>

        <div className='flex-1 min-h-0 bg-background print:overflow-visible'>
            <ScrollArea className="h-full px-6 py-4 print:h-auto">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center p-12 gap-2">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <span className="text-xs text-muted-foreground">جاري سحب البيانات...</span>
                    </div>
                ) : allPassengers.length === 0 ? (
                    <div className="text-center p-12 opacity-40">
                        <Users className="h-12 w-12 mx-auto mb-2" />
                        <p className="text-sm">لا توجد حجوزات مؤكدة لهذه الرحلة بعد.</p>
                    </div>
                ) : (
                    <div className="space-y-3 pb-6 print:space-y-4 font-mono">
                        {allPassengers.map((p, i) => (
                            <div key={`${p.bookingId}-${i}`} className="flex items-center justify-between p-4 border rounded-xl bg-card/50 border-primary/10 print:border-black print:rounded-none">
                                <div className="flex items-center gap-4">
                                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 font-black text-primary print:text-black print:border-black">
                                        {p.atomicIndex}
                                    </div>
                                    <div className="flex flex-col font-sans">
                                        <span className="font-bold text-sm print:text-lg">{p.name}</span>
                                        <div className="flex items-center gap-3 mt-1 font-mono text-[10px] text-muted-foreground print:text-black">
                                            <span className="bg-muted px-1.5 py-0.5 rounded border border-primary/5 print:border-black">
                                                {formatBookingId(p.bookingId)}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Fingerprint className="h-3 w-3" /> {p.documentNumber}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <Badge variant={p.type === 'adult' ? 'default' : 'outline'} className="text-[9px] font-bold h-5 print:text-black print:border-black">
                                    {p.type === 'adult' ? 'بالغ' : p.type === 'minor' ? 'قاصر' : 'رضيع'}
                                </Badge>
                            </div>
                        ))}
                    </div>
                )}
            </ScrollArea>
        </div>
        
        <div className="p-3 bg-muted/20 border-t border-primary/5 text-center print:hidden">
            <p className="text-[9px] text-muted-foreground uppercase tracking-widest font-mono">
                Official Operational Manifest
            </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
