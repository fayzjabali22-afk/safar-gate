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
import { Loader2, User, Users, ShieldCheck, Globe, Fingerprint, Clock, SortAsc, Printer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Booking } from '@/lib/data';
import { ScrollArea } from '../ui/scroll-area';
import { cn } from '@/lib/utils';
import { formatTripId, formatBookingId, formatPaxIndex } from '@/lib/formatters';

interface TripManifestDialogProps {
  tripId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * @file src/components/carrier/trip-manifest-dialog.tsx
 * @description SOVEREIGN TRIP MANIFEST [CMD-321 UPDATED]
 * Optimized with Atomic Sequencing and official print branding.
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
        where('status', 'in', ['Confirmed', 'Completed']),
        orderBy('createdAt', 'asc')
      );
  }, [open, tripId, firestore, user]);

  const { data: bookings, isLoading } = useCollection<Booking>(bookingsQuery);

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  // [CMD-321] Sterilized Data Flattening with Atomic Indexing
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

    if (sortMode === 'alpha') {
        return [...flattened].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    }
    
    return [...flattened].sort((a, b) => a.bookingTime - b.bookingTime);
  }, [bookings, sortMode]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[85vh] flex flex-col border-primary/20 p-0 overflow-hidden bg-background print:max-h-none print:h-auto print:max-w-none print:border-none print:shadow-none">
        
        {/* SOVEREIGN LEGAL HEADER - PRINT ONLY */}
        <div className="hidden print:flex flex-col items-center justify-center p-8 border-b-2 border-black mb-6 text-black">
            <h1 className="text-3xl font-black mb-2 uppercase">بوابة سفر - كشف الركاب الرسمي</h1>
            <div className="grid grid-cols-2 gap-x-12 gap-y-2 text-sm w-full mt-4">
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
                <DialogDescription className="text-[10px] uppercase tracking-tighter opacity-70 font-mono">
                    Manifest • {formatTripId(tripId || '')}
                </DialogDescription>
            </div>
            
            <div className="flex bg-background/50 border rounded-lg p-1 gap-1">
                <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-7 px-2 text-[10px] gap-1 hover:bg-primary hover:text-secondary transition-colors"
                    onClick={handlePrint}
                >
                    <Printer className="h-3 w-3" /> طباعة
                </Button>
                <div className="w-px h-4 bg-border self-center mx-1" />
                <Button 
                    variant={sortMode === 'time' ? 'secondary' : 'ghost'} 
                    size="sm" 
                    className="h-7 px-2 text-[10px] gap-1"
                    onClick={() => setSortMode('time')}
                >
                    <Clock className="h-3 w-3" /> زمني
                </Button>
                <Button 
                    variant={sortMode === 'alpha' ? 'secondary' : 'ghost'} 
                    size="sm" 
                    className="h-7 px-2 text-[10px] gap-1"
                    onClick={() => setSortMode('alpha')}
                >
                    <SortAsc className="h-3 w-3" /> أبجدي
                </Button>
            </div>
          </div>
        </DialogHeader>

        <div className='flex-1 min-h-0 bg-background print:overflow-visible'>
            <ScrollArea className="h-full px-6 py-4 print:h-auto print:overflow-visible">
                {isLoading ? (
                <div className="flex flex-col items-center justify-center p-12 gap-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <span className="text-xs text-muted-foreground animate-pulse">جاري سحب البيانات الوثائقية...</span>
                </div>
                ) : allPassengers.length === 0 ? (
                <div className="text-center p-12 space-y-3 opacity-40">
                    <Users className="h-12 w-12 mx-auto text-muted-foreground" />
                    <p className="text-sm font-medium">لا توجد حجوزات مؤكدة لهذه الرحلة.</p>
                </div>
                ) : (
                <div className="space-y-3 pb-6 print:space-y-4">
                    {allPassengers.map((passenger, index) => (
                    <div key={`${passenger.bookingId}-${index}`} className="flex items-center justify-between p-4 border rounded-xl bg-card/50 border-primary/10 hover:bg-secondary/20 transition-all group print:border-black print:bg-white print:text-black print:rounded-none">
                        <div className="flex items-center gap-4">
                            <div className="flex flex-col items-center justify-center w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 print:border-black">
                                <span className="text-[10px] font-black text-primary print:text-black font-mono">{passenger.atomicIndex}</span>
                            </div>
                            <div className="flex flex-col">
                                <span className="font-bold text-sm text-foreground tracking-tight print:text-black print:text-lg">{passenger.name}</span>
                                <div className="flex items-center gap-3 mt-1.5">
                                    <span className="flex items-center gap-1 text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded print:bg-transparent print:text-black print:border print:border-black font-mono">
                                        {formatBookingId(passenger.bookingId)}
                                    </span>
                                    <span className="flex items-center gap-1 text-[10px] font-mono text-primary/60 print:text-black">
                                        <Fingerprint className="h-3 w-3" /> {passenger.documentNumber}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <Badge variant={passenger.type === 'adult' ? 'default' : 'outline'} className="text-[9px] font-bold px-2 h-5 tracking-tighter print:text-black print:border-black">
                            {passenger.type === 'adult' ? 'بالغ' : passenger.type === 'minor' ? 'قاصر' : 'رضيع'}
                        </Badge>
                    </div>
                    ))}
                </div>
                )}
            </ScrollArea>
        </div>
        
        <div className="p-4 bg-muted/20 border-t border-primary/5 text-center print:hidden">
            <p className="text-[9px] text-muted-foreground uppercase tracking-widest font-mono">
                {sortMode === 'time' ? 'Sorted by Booking Sequence' : 'Sorted Alphabetically'}
            </p>
        </div>

        <div className="hidden print:block text-[8px] text-center mt-12 pt-4 border-t border-gray-300 text-gray-500">
            تم استخراج هذه الوثيقة آلياً عبر نظام سفريات. أي تلاعب يعرض صاحبه للمساءلة القانونية.
        </div>
      </DialogContent>
    </Dialog>
  );
}
