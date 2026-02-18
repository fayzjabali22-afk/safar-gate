'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, Loader2, CheckCircle2, Users, Play, Plus, Minus, Route, Info } from 'lucide-react';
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

interface MyTripsListProps {
  trips: Trip[];
  isLoading: boolean;
  onEdit: (trip: Trip) => void;
}

/**
 * @file src/components/carrier/my-trips-list.tsx
 * @description CARRIER OPERATIONAL LIST [STERILIZED CMD-324]
 * Implements Ghost Seat Controls with centralized engine calls.
 */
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
      <div className="text-center py-16 text-muted-foreground border-2 border-dashed rounded-2xl bg-card col-span-full opacity-60">
        <Route className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
        <p className="font-bold">لا توجد رحلات مجدولة حالياً.</p>
        <p className="text-xs mt-1">أسس رحلة جديدة لبدء العمل.</p>
      </div>
  );

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {trips.map((trip) => {
            const isThisTripProcessing = isProcessing?.endsWith(trip.id);
            const isTripInTransit = trip.status === 'In-Transit';
            const available = trip.availableSeats || 0;
            const capacity = trip.vehicleCapacity || userProfile?.vehicleCapacity || 4;
            const systemBooked = trip.bookingIds?.length || 0;
            
            return (
              <TripCardBase 
                key={trip.id} 
                trip={trip}
                headerAction={trip.status === 'Planned' && (
                    <Button size="sm" className="gap-1 h-8 shadow-lg bg-blue-600 hover:bg-blue-700" onClick={() => startTrip(trip)} disabled={isThisTripProcessing}>
                        {isThisTripProcessing ? <Loader2 className="h-3 w-3 animate-spin"/> : <Play className="h-3.5 w-3.5"/>}
                        <span className="text-[10px] font-bold">بدء الرحلة الآن</span>
                    </Button>
                )}
                vehicleAction={
                    <div className="w-12 h-12 rounded-md bg-muted overflow-hidden relative border border-border/50">
                        {trip.vehicleImageUrls?.[0] && <Image src={trip.vehicleImageUrls[0]} alt="Vehicle" fill className="object-cover" />}
                    </div>
                }
              >
                {/* [CMD-324] GHOST SEAT CONTROL UNIT */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between bg-muted/30 p-3 rounded-xl border border-dashed border-primary/10">
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest opacity-70">المقاعد المتاحة للبيع</span>
                            <span className="text-[9px] text-primary/60 font-medium flex items-center gap-1">
                                <Info className="h-2.5 w-2.5" />
                                استخدم (-) لحجب ركاب الهاتف
                            </span>
                        </div>
                        <div className="flex items-center gap-4">
                            <Button 
                                size="icon" 
                                variant="outline" 
                                className="h-9 w-9 rounded-full text-red-600 border-red-100 bg-background shadow-sm active:scale-90 transition-transform" 
                                disabled={available <= 0 || isThisTripProcessing || isTripInTransit} 
                                onClick={() => changeSeats(trip, -1)}
                            >
                                <Minus className="h-4 w-4" />
                            </Button>
                            <span className={cn("text-2xl font-mono font-black", available <= 0 ? "text-red-600" : "text-primary")}>
                                {available}
                            </span>
                            <Button 
                                size="icon" 
                                variant="outline" 
                                className="h-9 w-9 rounded-full text-emerald-600 border-emerald-100 bg-background shadow-sm active:scale-90 transition-transform" 
                                disabled={(available + systemBooked) >= capacity || isThisTripProcessing || isTripInTransit} 
                                onClick={() => changeSeats(trip, 1)}
                            >
                                <Plus className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </div>
                
                {isTripInTransit ? (
                    <Button size="lg" className="w-full bg-green-600 hover:bg-green-700 text-white gap-2 mt-2 shadow-lg" onClick={() => completeTrip(trip)} disabled={isThisTripProcessing}>
                        {isThisTripProcessing ? <Loader2 className="h-4 w-4 animate-spin"/> : <CheckCircle2 className="h-4 w-4" />}
                        <span className="font-bold">إنهاء الرحلة وتوثيق السجل</span>
                    </Button>
                ) : (
                    <div className="flex gap-2 mt-2">
                        <Button variant="outline" size="sm" className="gap-2 flex-1 h-10 rounded-xl" onClick={() => setManifestTripId(trip.id)} disabled={isThisTripProcessing}>
                            <Users className="h-4 w-4" />
                            <span className="font-bold">كشف الركاب</span>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => onEdit(trip)} className="h-10 w-10 text-blue-600 hover:bg-blue-50" disabled={isThisTripProcessing}><Edit className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => setTripToCancel(trip)} className="h-10 w-10 text-destructive hover:bg-red-50" disabled={isThisTripProcessing}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                )}
              </TripCardBase>
            )
        })}
      </div>

      {/* Confirmation Dialogs */}
      <AlertDialog open={!!tripToCancel} onOpenChange={(open) => !open && setTripToCancel(null)}>
        <AlertDialogContent className="rounded-2xl">
            <AlertDialogHeader>
                <AlertDialogTitle>تأكيد إلغاء الرحلة</AlertDialogTitle>
                <AlertDialogDescription>
                    هل أنت متأكد من رغبتك في إلغاء هذه الرحلة؟ سيتم إعلام المسافرين فوراً إذا وجدوا. هذا الإجراء نهائي.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel className="rounded-xl">تراجع</AlertDialogCancel>
                <AlertDialogAction onClick={handleConfirmCancel} className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-xl">تأكيد الإلغاء</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <TransferRequestDialog isOpen={!!tripToTransfer} onOpenChange={(open) => !open && setTripToTransfer(null)} trip={tripToTransfer} />
      <TripManifestDialog tripId={manifestTripId} open={!!manifestTripId} onOpenChange={(open) => !open && setManifestTripId(null)} />
    </>
  );
}
