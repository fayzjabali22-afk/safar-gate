'use client';

import { useState, useMemo } from 'react';
import { useUser, useDoc, useFirestore, useCollection } from '@/firebase';
import { doc, collection, query, where, orderBy, limit } from 'firebase/firestore';
import Link from 'next/link';
import { AlertCircle, Route, Search, ChevronLeft, ArrowRightLeft, ShieldCheck, PlayCircle } from 'lucide-react';
import { BookingActionCard } from '@/components/carrier/booking-action-card';
import { MyTripsList } from '@/components/carrier/my-trips-list';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import type { Trip } from '@/lib/data';
import { EditTripDialog, type EditTripFormValues } from '@/components/carrier/edit-trip-dialog';
import { CarrierTrustSheet } from '@/components/carrier/carrier-trust-sheet';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { useUserProfile } from '@/hooks/use-user-profile';
import { SubscriptionStatusCard } from '@/components/carrier/subscription-status-card';
import { useCarrierInbox } from '@/hooks/use-carrier-inbox';
import { formatCarrierId } from '@/lib/formatters';
import { Badge } from '@/components/ui/badge';
import { useTripActions } from '@/hooks/use-trip-actions';

/**
 * @file src/app/carrier/page.tsx
 * @description CARRIER ACTION CENTER [STERILIZED CMD-323]
 * High-performance "Live Radar" dashboard.
 * Prioritizes the active 'In-Transit' trip for immediate operational control.
 */
export default function CarrierDashboardPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { profile: userProfile, loading: loadingProfile } = useUserProfile(user?.uid);
  const { editTrip } = useTripActions();
  
  const [tripToEdit, setTripToEdit] = useState<Trip | null>(null);
  const [isMyTrustSheetOpen, setIsMyTrustSheetOpen] = useState(false);
  
  const { 
    bookings: pendingBookings, 
    transfers: urgentTransfers, 
    loading: loadingInbox, 
    handleBookingUpdate 
  } = useCarrierInbox();

  // [CMD-323] Live Radar Logic: Prioritize active trip ID from profile lock
  const activeTripRef = useMemo(() => {
    if (!firestore || !userProfile?.currentActiveTripId) return null;
    return doc(firestore, 'trips', userProfile.currentActiveTripId);
  }, [firestore, userProfile]);
  
  const { data: activeTrip, isLoading: loadingActiveTrip } = useDoc<Trip>(activeTripRef);

  // Fallback: Show next upcoming planned trip if no trip is currently active
  const upcomingTripsQuery = useMemo(() => {
    if (!firestore || !user?.uid || userProfile?.currentActiveTripId) return null;
    return query(
        collection(firestore, 'trips'),
        where('carrierId', '==', user.uid),
        where('status', '==', 'Planned'),
        orderBy('departureDate', 'asc'),
        limit(1)
    );
  }, [firestore, user?.uid, userProfile?.currentActiveTripId]);

  const { data: upcomingTrips, isLoading: loadingUpcoming } = useCollection<Trip>(upcomingTripsQuery);

  const displayedTrip = activeTrip || upcomingTrips?.[0];
  const isTripInTransit = displayedTrip?.status === 'In-Transit';

  const handleConfirmEdit = async (trip: Trip, data: EditTripFormValues) => {
    const success = await editTrip(trip, data);
    if (success) setTripToEdit(null);
  };
  
  const loading = loadingInbox || loadingProfile || loadingActiveTrip || loadingUpcoming;

  return (
    <>
      <div className="space-y-6 p-4 pb-20 animate-in fade-in slide-in-from-bottom-2">
         
         {/* 1. Identity Card (Atomic) [CMD-322] */}
         <div className="mb-6">
            <Card className="relative overflow-hidden border-0 shadow-md bg-gradient-to-br from-primary/5 via-background to-background">
                <div className="p-4 flex items-center justify-between relative z-10">
                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <Avatar className="h-14 w-14 border-2 border-background shadow-sm">
                                <AvatarImage src={userProfile?.photoURL || ""} alt="User" />
                                <AvatarFallback>{userProfile?.firstName?.[0]}</AvatarFallback>
                            </Avatar>
                            <Badge className="absolute -bottom-2 -right-2 bg-primary text-secondary text-[8px] font-black border-2 border-background px-1.5 h-5 flex items-center gap-1 shadow-lg font-mono">
                                <ShieldCheck className="h-2.5 w-2.5" />
                                {formatCarrierId(user?.uid)}
                            </Badge>
                        </div>
                        <div>
                            <h1 className="font-bold text-lg">{userProfile?.firstName} {userProfile?.lastName}</h1>
                            <span className="text-[10px] font-medium text-muted-foreground bg-secondary/50 px-2 py-0.5 rounded-full border border-border/50">كابتن سفريات</span>
                        </div>
                    </div>
                    <button onClick={() => setIsMyTrustSheetOpen(true)} className="flex flex-col items-center gap-1 active:scale-95 transition-transform">
                        <div className="h-10 w-10 bg-background rounded-full flex items-center justify-center shadow-sm border border-border"><ChevronLeft className="h-5 w-5 text-muted-foreground" /></div>
                        <span className="text-[9px] font-bold text-muted-foreground">السجل</span>
                    </button>
                </div>
            </Card>
         </div>

         <SubscriptionStatusCard />

         {(urgentTransfers?.length || 0) > 0 && (
             <Link href="/carrier/bookings">
                <Alert className="bg-red-50 border-red-200 animate-pulse cursor-pointer">
                    <ArrowRightLeft className="h-4 w-4 text-red-600" />
                    <AlertTitle className="text-red-700 font-bold">نداء عاجل: طلب نقل ركاب</AlertTitle>
                    <AlertDescription className="text-red-600 text-xs">زميل لك يطلب المساعدة. اضغط للاستجابة.</AlertDescription>
                </Alert>
             </Link>
         )}

         {/* 2. Urgent Tasks Radar */}
         {!isTripInTransit && (
             <section className="space-y-3">
                <h3 className="text-sm font-bold text-orange-600 flex items-center gap-2"><AlertCircle className="h-4 w-4"/> طلبات تنتظر قرارك</h3>
                {loadingInbox ? (
                   <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-40 w-full rounded-xl" /><Skeleton className="h-40 w-full rounded-xl" /></div>
                ) : pendingBookings && pendingBookings.length > 0 ? (
                   <div className="grid gap-4 md:grid-cols-2">
                      {pendingBookings.slice(0, 4).map(booking => (
                         <BookingActionCard 
                            key={booking.id} 
                            booking={booking} 
                            onReject={() => handleBookingUpdate(booking.id, 'reject')} 
                            onAccept={() => handleBookingUpdate(booking.id, 'accept')}
                         />
                      ))}
                   </div>
                ) : (
                   <Alert className="bg-muted/30 border-dashed">
                      <Search className="h-4 w-4 text-muted-foreground" />
                      <AlertTitle className="text-sm">صندوق المهام نظيف</AlertTitle>
                      <AlertDescription className="text-xs">تفقد <Link href="/carrier/opportunities" className="underline text-primary font-bold">سوق الطلبات</Link>.</AlertDescription>
                   </Alert>
                )}
             </section>
         )}

         {/* 3. Live Radar Display Unit [CMD-323] */}
         {loading ? <Skeleton className="h-48 w-full rounded-xl" /> : displayedTrip ? (
             <section className="space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2 text-primary">
                    {isTripInTransit ? <PlayCircle className="h-4 w-4 animate-pulse text-green-500" /> : <Route className="h-4 w-4" />}
                    {isTripInTransit ? 'الرحلة النشطة حالياً' : 'العملية القادمة'}
                </h3>
                <MyTripsList trips={[displayedTrip]} isLoading={false} onEdit={setTripToEdit} />
             </section>
         ) : !loading && (
            <div className="p-12 text-center border-2 border-dashed rounded-2xl bg-muted/10 opacity-60">
                <Route className="h-10 w-10 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm font-medium">جاهز للتحرك؟</p>
                <p className="text-xs text-muted-foreground">أسس رحلة جديدة لبدء استقبال الحجوزات.</p>
            </div>
         )}
      </div>

      <EditTripDialog isOpen={!!tripToEdit} onOpenChange={(open) => !open && setTripToEdit(null)} trip={tripToEdit} onConfirm={handleConfirmEdit} />
      <CarrierTrustSheet isOpen={isMyTrustSheetOpen} onClose={() => setIsMyTrustSheetOpen(false)} carrierId={user?.uid || null} />
    </>
  );
}
