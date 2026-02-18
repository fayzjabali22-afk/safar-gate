'use client';

import { useState, useMemo } from 'react';
import { useUser, useDoc, useFirestore, updateDocumentNonBlocking, useCollection } from '@/firebase';
import { doc, serverTimestamp, collection, query, where, orderBy, limit } from 'firebase/firestore';
import Link from 'next/link';
import { AlertCircle, Route, Search, ChevronLeft, ArrowRightLeft, Zap, ShieldCheck, PlayCircle } from 'lucide-react';
import { BookingActionCard } from '@/components/carrier/booking-action-card';
import { MyTripsList } from '@/components/carrier/my-trips-list';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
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

/**
 * @file src/app/carrier/page.tsx
 * @description CARRIER ACTION CENTER [CMD-323-ST]
 * Implementing "Live Radar" to guide carriers through their trip lifecycle.
 */
export default function CarrierDashboardPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { profile: userProfile, loading: loadingProfile } = useUserProfile(user?.uid);
  const { toast } = useToast();
  const [tripToEdit, setTripToEdit] = useState<Trip | null>(null);
  const [isMyTrustSheetOpen, setIsMyTrustSheetOpen] = useState(false);
  
  const { 
    bookings: pendingBookings, 
    directTrips: directRequests, 
    transfers: urgentTransfers, 
    loading: loadingInbox, 
    handleBookingUpdate 
  } = useCarrierInbox();

  // [CMD-323] Live Radar Logic: Prioritize active trip, then upcoming planned trip
  const activeTripRef = useMemo(() => {
    if (!firestore || !userProfile?.currentActiveTripId) return null;
    return doc(firestore, 'trips', userProfile.currentActiveTripId);
  }, [firestore, userProfile]);
  
  const { data: activeTrip, isLoading: loadingActiveTrip } = useDoc<Trip>(activeTripRef);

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

  const handleEditTrip = (trip: Trip) => setTripToEdit(trip);
  
  const handleConfirmEdit = async (trip: Trip, data: EditTripFormValues) => {
    if (!firestore) return;
    const tripRef = doc(firestore, 'trips', trip.id);
    updateDocumentNonBlocking(tripRef, { ...data, updatedAt: serverTimestamp() });
    toast({ title: "تم تحديث الرحلة", description: "تم حفظ التعديلات على رحلتك." });
    setTripToEdit(null);
  };
  
  const loading = loadingInbox || loadingProfile || loadingActiveTrip || loadingUpcoming;

  return (
    <>
      <div className="space-y-6 p-4 pb-20 animate-in fade-in slide-in-from-bottom-2">
         
         {/* 1. Identity Card */}
         <div className="mb-6 space-y-4">
            <Card className="relative overflow-hidden border-0 shadow-md bg-gradient-to-br from-primary/5 via-background to-background">
                <div className="absolute top-0 left-0 w-24 h-24 bg-primary/10 rounded-full blur-3xl -translate-x-10 -translate-y-10" />
                <div className="p-4 flex items-center justify-between relative z-10">
                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <Avatar className="h-14 w-14 border-2 border-background shadow-sm">
                                <AvatarImage src={userProfile?.photoURL || ""} alt="User" />
                                <AvatarFallback>{userProfile?.firstName?.[0]}</AvatarFallback>
                            </Avatar>
                            <Badge className="absolute -bottom-2 -right-2 bg-primary text-secondary text-[8px] font-black border-2 border-background px-1.5 h-5 flex items-center gap-1 shadow-lg">
                                <ShieldCheck className="h-2.5 w-2.5" />
                                {formatCarrierId(user?.uid)}
                            </Badge>
                        </div>
                        <div className="pr-2">
                            <h1 className="font-bold text-lg text-foreground flex items-center gap-2">
                                {userProfile?.firstName} {userProfile?.lastName}
                            </h1>
                            <span className="text-xs font-medium text-muted-foreground bg-secondary/50 px-3 py-1 rounded-full border border-border/50">
                                كابتن سفريات
                            </span>
                        </div>
                    </div>
                    <button 
                        onClick={() => setIsMyTrustSheetOpen(true)}
                        className="flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform"
                    >
                        <div className="h-10 w-10 bg-background rounded-full flex items-center justify-center shadow-sm border border-border hover:bg-muted">
                            <ChevronLeft className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <span className="text-[10px] font-medium text-muted-foreground">السجل</span>
                    </button>
                </div>
            </Card>
         </div>

         <SubscriptionStatusCard />

         {(urgentTransfers?.length || 0) > 0 && (
             <Link href="/carrier/bookings">
                <Alert className="bg-red-50 border-red-200 animate-pulse cursor-pointer hover:bg-red-100 transition-colors">
                    <ArrowRightLeft className="h-4 w-4 text-red-600" />
                    <AlertTitle className="text-red-700 font-bold">نداء عاجل: طلب نقل ركاب</AlertTitle>
                    <AlertDescription className="text-red-600 text-xs">زميل لك يطلب المساعدة. اضغط للاستجابة فوراً.</AlertDescription>
                </Alert>
             </Link>
         )}

         {/* [CMD-323] Dynamic Task Prioritization */}
         {!isTripInTransit && (
             <section className="space-y-3">
                <div className="flex items-center justify-between">
                   <h3 className="text-sm font-bold text-orange-600 flex items-center gap-2"><AlertCircle className="h-4 w-4"/> طلبات تنتظر قرارك</h3>
                   {pendingBookings && pendingBookings.length > 0 && <Link href="/carrier/bookings" className="text-xs text-primary hover:underline">عرض الكل</Link>}
                </div>
                
                {loadingInbox ? (
                   <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"><Skeleton className="h-40 w-full" /><Skeleton className="h-40 w-full" /></div>
                ) : pendingBookings && pendingBookings.length > 0 ? (
                   <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {pendingBookings.slice(0, 3).map(booking => (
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
                      <AlertTitle className="text-sm">لا توجد طلبات معلقة</AlertTitle>
                      <AlertDescription className="text-xs text-muted-foreground">صندوق الوارد نظيف. تفقد <Link href="/carrier/opportunities" className="underline font-medium text-primary">سوق الطلبات</Link>.</AlertDescription>
                   </Alert>
                )}
             </section>
         )}

         {/* [CMD-323] Live Radar Unit */}
         {loading ? <Skeleton className="h-48 w-full rounded-xl" /> : displayedTrip ? (
             <section className="space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2 text-primary">
                    {isTripInTransit ? <PlayCircle className="h-4 w-4 animate-pulse text-green-500" /> : <Route className="h-4 w-4" />}
                    {isTripInTransit ? 'الرحلة النشطة حالياً' : 'العملية القادمة'}
                </h3>
                <MyTripsList trips={[displayedTrip]} isLoading={false} onEdit={handleEditTrip} />
             </section>
         ) : !loading && (
            <div className="p-8 text-center border-2 border-dashed rounded-2xl bg-muted/10 opacity-60">
                <Route className="h-10 w-10 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm font-medium">جاهز للتحرك؟</p>
                <p className="text-xs text-muted-foreground">لا توجد رحلات مجدولة. أسس رحلة جديدة الآن.</p>
            </div>
         )}
      </div>

      <EditTripDialog isOpen={!!tripToEdit} onOpenChange={(open) => !open && setTripToEdit(null)} trip={tripToEdit} onConfirm={handleConfirmEdit} />
      <CarrierTrustSheet isOpen={isMyTrustSheetOpen} onClose={() => setIsMyTrustSheetOpen(false)} carrierId={user?.uid || null} />
    </>
  );
}
