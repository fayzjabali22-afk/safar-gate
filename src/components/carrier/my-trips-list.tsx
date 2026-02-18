'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, Loader2, CheckCircle2, Users, Play, Route, Plus, Minus } from 'lucide-react';
import type { Trip } from '@/lib/data';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { TransferRequestDialog } from './transfer-request-dialog';
import { TripManifestDialog } from './trip-manifest-dialog';
import { useTripActions } from '@/hooks/use-trip-actions';
import { TripCardBase } from '@/components/trip/trip-card-base';
import Image from 'next/image';
import { useUserProfile } from '@/hooks/use-user-profile';
import { useUser } from '@/firebase';
import { cn } from '@/lib/utils';

/**
 * @file src/components/carrier/my-trips-list.tsx
 * @description SOVEREIGN TRIP LIST [STERILIZED CMD-323]
 * High-precision view component.
 * Delegating all operations to the useTripActions state machine.
 */
const triggerHaptic = (type: 'success' | 'limit') => {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(type === 'limit' ? [50, 50, 50] : 15);
  }
};

interface MyTripsListProps {
  trips: Trip[];
  isLoading: boolean;
  onEdit: (trip: Trip) => void;
}

export function MyTripsList({ trips, isLoading, onEdit }: MyTripsListProps) {
  const [tripToCancel, setTripToCancel] = useState<Trip | null>(null);
  const [tripToTransfer, setTripToTransfer] = useState<Trip | null>(null);
  const [manifestTripId, setManifestTripId] = useState<string | null>(null);
  
  const { isProcessing, completeTrip, cancelTrip, changeSeats, startTrip } = useTripActions();
  const { user } = useUser();
  const { profile: userProfile } = useUserProfile(user?.uid);

  const handleConfirmCancel = async () => {
    if (!tripToCancel) return;
    const result = await cancelTrip(tripToCancel);
    if (result === 'transfer') setTripToTransfer(tripToCancel);
    setTripToCancel(null);
  };

  if (isLoading) return <div className="text-center py-10 text-muted-foreground">جاري تحميل رحلاتك...</div>;
  
  if (!trips?.length) return (
      <div className="text-center py-16 text-muted-foreground border-2 border-dashed rounded-lg bg-card col-span-full">
        <Route className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
        <p className="font-bold">لا توجد رحلات مجدولة حالياً.</p>
      </div>
  );

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {trips.map((trip) => {
            const isThisTripProcessing = isProcessing?.endsWith(trip.id);
            
            // Start Trip Button Logic [CMD-323]
            const statusButton = trip.status === 'Planned' 
                ? { label: 'بدء الرحلة الآن', icon: Play, action: () => startTrip(trip), className: "bg-blue-600 hover:bg-blue-700" }
                : null;
            
            const capacity = userProfile?.vehicleCapacity || 0;
            const available = trip.availableSeats || 0;
            const booked = Math.max(0, capacity - available);
            const fillPercentage = capacity > 0 ? Math.min(100, (booked / capacity) * 100) : 0;
            const isFull = available <= 0;

            return (
              <TripCardBase 
                key={trip.id} 
                trip={trip}
                headerAction={statusButton && (
                    <Button size="sm" className={`gap-1 h-8 shadow-lg ${statusButton.className}`} onClick={statusButton.action} disabled={isThisTripProcessing}>
                        {isThisTripProcessing ? <Loader2 className="h-3 w-3 animate-spin"/> : <statusButton.icon className="h-3.5 w-3.5"/>}
                        <span className="text-[10px] font-bold">{statusButton.label}</span>
                    </Button>
                )}
                vehicleAction={
                    <div className="w-12 h-12 rounded-md bg-muted overflow-hidden relative">
                        {trip.vehicleImageUrls?.[0] && <Image src={trip.vehicleImageUrls[0]} alt="Vehicle" fill className="object-cover" />}
                    </div>
                }
              >
                {/* Visual Capacity Monitor */}
                <div className="w-full space-y-1 mb-1 mt-1 font-mono">
                   <div className="flex justify-between text-[10px] text-muted-foreground px-1">
                       <span>مشغول: {booked}</span>
                       <span>السعة: {capacity}</span>
                   </div>
                   <div className="h-2 w-full bg-secondary/50 rounded-full overflow-hidden border">
                       <div className={cn("h-full transition-all duration-500", isFull ? "bg-red-500" : "bg-emerald-500")} style={{ width: `${fillPercentage}%` }} />
                   </div>
                </div>

                {/* Seat Management Controls */}
                <div className="flex items-center justify-between bg-muted/30 p-2 rounded-lg border border-dashed">
                    <span className="text-xs font-bold text-muted-foreground">المقاعد المتاحة:</span>
                    <div className="flex items-center gap-3">
                        <Button size="icon" variant="outline" className="h-8 w-8 rounded-full text-red-600" disabled={isFull || isThisTripProcessing || trip.status !== 'Planned'} onClick={() => { triggerHaptic('success'); changeSeats(trip, -1); }}>
                            <Plus className="h-4 w-4" />
                        </Button>
                        <span className={cn("text-xl font-mono font-black", isFull ? "text-red-600" : "text-primary")}>{available}</span>
                        <Button size="icon" variant="outline" className="h-8 w-8 rounded-full text-emerald-600" disabled={available >= capacity || isThisTripProcessing || trip.status !== 'Planned'} onClick={() => { triggerHaptic('success'); changeSeats(trip, 1); }}>
                            <Minus className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
                
                {/* Contextual Action Footer */}
                {trip.status === 'In-Transit' ? (
                    <Button size="lg" className="w-full bg-green-600 hover:bg-green-700 text-white gap-1 mt-2" onClick={() => completeTrip(trip)} disabled={isThisTripProcessing}>
                        {isThisTripProcessing ? <Loader2 className="h-4 w-4 animate-spin"/> : <CheckCircle2 className="h-4 w-4" />}
                        <span>إنهاء الرحلة</span>
                    </Button>
                ) : (
                    <div className="flex gap-2 mt-2">
                        <Button variant="outline" size="sm" className="gap-2 flex-1" onClick={() => setManifestTripId(trip.id)} disabled={isThisTripProcessing}>
                            <Users className="h-4 w-4" />
                            <span>المنفست</span>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => onEdit(trip)} className="text-blue-600" disabled={isThisTripProcessing}><Edit className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => setTripToCancel(trip)} className="text-destructive" disabled={isThisTripProcessing}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                )}
              </TripCardBase>
            )
        })}
      </div>
      <AlertDialog open={!!tripToCancel} onOpenChange={(open) => !open && setTripToCancel(null)}>
        <AlertDialogContent>
            <AlertDialogHeader><AlertDialogTitle>إلغاء الرحلة</AlertDialogTitle><AlertDialogDescription>هل أنت متأكد من إلغاء هذه الرحلة؟ لا يمكن التراجع عن هذا الإجراء.</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel>تراجع</AlertDialogCancel><AlertDialogAction onClick={handleConfirmCancel} className="bg-destructive">تأكيد الإلغاء</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <TransferRequestDialog isOpen={!!tripToTransfer} onOpenChange={(open) => !open && setTripToTransfer(null)} trip={tripToTransfer} />
      <TripManifestDialog tripId={manifestTripId} open={!!manifestTripId} onOpenChange={(open) => !open && setManifestTripId(null)} />
    </>
  );
}
