'use client';

import { useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from '@/components/ui/dialog';
import { useCollection, useFirestore, useUser } from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { Loader2, User, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { Booking } from '@/lib/data';
import { ScrollArea } from '../ui/scroll-area';
import { cn } from '@/lib/utils';

interface TripManifestDialogProps {
  tripId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TripManifestDialog({ tripId, open, onOpenChange }: TripManifestDialogProps) {
  const firestore = useFirestore();
  const { user } = useUser();

  const bookingsQuery = useMemo(() => {
    if (!open || !tripId || !firestore || !user) return null;
    return query(
        collection(firestore, 'bookings'),
        where('tripId', '==', tripId),
        where('carrierId', '==', user.uid),
        where('status', 'in', ['Confirmed', 'Completed']),
        orderBy('createdAt', 'desc')
      );
  }, [open, tripId, firestore, user]);

  const { data: bookings, isLoading } = useCollection<Booking>(bookingsQuery);

  const allPassengers = useMemo(() => {
    if (!bookings) return [];
    return bookings.flatMap(b => 
        (b.passengersDetails || []).map(p => ({ ...p, bookingId: b.id }))
    ).sort((a,b) => a.name.localeCompare(b.name));
  }, [bookings]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[80vh] flex flex-col border-primary/20">
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2 text-primary'>
            <Users className='h-5 w-5' /> 
            <span>كشف الركاب السيادي (Manifest)</span>
          </DialogTitle>
          <DialogDescription>قائمة الركاب الموثقة والمدققة أمنياً لهذه الرحلة.</DialogDescription>
        </DialogHeader>

        <div className='flex-1 min-h-0'>
            <ScrollArea className="h-full">
                {isLoading ? (
                <div className="flex justify-center p-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
                ) : !allPassengers || allPassengers.length === 0 ? (
                <div className="text-center p-8 text-muted-foreground">
                    لا يوجد ركاب مؤكدين لهذه الرحلة حتى الآن.
                </div>
                ) : (
                <div className="space-y-3 p-1">
                    {allPassengers.map((passenger, index) => (
                    <div key={`${passenger.bookingId}-${index}`} className="flex items-center justify-between p-3 border rounded-lg bg-card/50 hover:bg-accent/5 transition-colors border-primary/10">
                        <div className="flex items-center gap-3">
                            <div className="bg-primary/10 p-2 rounded-full shrink-0">
                                <User className="h-4 w-4 text-primary" />
                            </div>
                            <div className="flex flex-col">
                                <span className="font-bold text-sm leading-tight text-foreground">{passenger.name}</span>
                                <div className="flex items-center gap-2 mt-1">
                                    <Badge variant="secondary" className="text-[9px] font-normal px-1.5 h-4">
                                        {passenger.nationality}
                                    </Badge>
                                    <span className="text-[10px] text-muted-foreground font-mono">
                                        DOC: {passenger.documentNumber}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <Badge variant={passenger.type === 'adult' ? 'default' : 'outline'} className="text-[10px] h-5 px-2">
                            {passenger.type === 'adult' ? 'بالغ' : passenger.type === 'minor' ? 'قاصر' : 'رضيع'}
                        </Badge>
                    </div>
                    ))}
                </div>
                )}
            </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
