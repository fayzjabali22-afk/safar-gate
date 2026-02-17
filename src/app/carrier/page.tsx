'use client';

import { useState, useMemo } from 'react';
import { useUser, useDoc, useFirestore, updateDocumentNonBlocking } from '@/firebase';
import { doc, serverTimestamp } from 'firebase/firestore';
import Link from 'next/link';
import { AlertCircle, Route, Search, ChevronLeft, ArrowRightLeft, Zap } from 'lucide-react';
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
// +++ BRAIN INJECTION: Using the Sovereign Hook +++
import { useCarrierInbox } from '@/hooks/use-carrier-inbox';

export default function CarrierDashboardPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { profile: userProfile, loading: loadingProfile } = useUserProfile(user?.uid);
  const { toast } = useToast();
  const [tripToEdit, setTripToEdit] = useState<Trip | null>(null);
  const [isMyTrustSheetOpen, setIsMyTrustSheetOpen] = useState(false);
  
  // +++ SOVEREIGN DATA SOURCE (Protocol 3/3) +++
  // We use the same hook as the Inbox page to ensure cached data reuse (Protocol 88)
  const { 
    bookings: pendingBookings, 
    directTrips: directRequests, 
    transfers: urgentTransfers, 
    loading: loadingInbox, 
    handleBookingUpdate 
  } = useCarrierInbox();

  // B. Next Trip (Maintained as Direct Fetch for Profile Context)
  // This is specific to the dashboard summary, kept separate from Inbox logic
  const nextTripRef = useMemo(() => {
    if (!firestore || !userProfile?.currentActiveTripId) return null;
    return doc(firestore, 'trips', userProfile.currentActiveTripId);
  }, [firestore, userProfile]);
  
  const { data: nextTrip, isLoading: loadingTrip } = useDoc<Trip>(nextTripRef);

  const hasUrgentTransfers = urgentTransfers && urgentTransfers.length > 0;
  const hasDirectRequests = directRequests && directRequests.length > 0;

  const handleEditTrip = (trip: Trip) => setTripToEdit(trip);
  
  const handleConfirmEdit = async (trip: Trip, data: EditTripFormValues) => {
    if (!firestore) return;
    const tripRef = doc(firestore, 'trips', trip.id);
    updateDocumentNonBlocking(tripRef, { ...data, updatedAt: serverTimestamp() });
    toast({ title: "تم تحديث الرحلة", description: "تم حفظ التعديلات على رحلتك." });
    setTripToEdit(null);
  };
  
  const loading = loadingInbox || loadingProfile || loadingTrip;

  return (
    <>
      <div className="space-y-6 p-4 pb-20 animate-in fade-in slide-in-from-bottom-2">
         
         {/* 1. Identity & Reputation Card */}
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
                        </div>
                        <div>
                            <h1 className="font-bold text-lg text-foreground flex items-center gap-2">
                                {userProfile?.firstName} {userProfile?.lastName}
                            </h1>
                            <span className="text-sm font-normal text-muted-foreground bg-secondary px-3 -mr-3 py-1.5 rounded-full">
                                 ناقل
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

         {/* 2. Emergency & Direct Alerts */}
         {(hasUrgentTransfers || hasDirectRequests) && (
             <div className="space-y-3 animate-pulse">
                 {hasUrgentTransfers && (
                     <Link href="/carrier/bookings">
                        <Alert className="bg-red-50 border-red-200 cursor-pointer hover:bg-red-100 transition-colors">
                            <ArrowRightLeft className="h-4 w-4 text-red-600" />
                            <AlertTitle className="text-red-700 font-bold">نداء عاجل: طلب نقل ركاب</AlertTitle>
                            <AlertDescription className="text-red-600 text-xs">زميل لك يطلب المساعدة في نقل ركاب. اضغط للاستجابة فوراً.</AlertDescription>
                        </Alert>
                     </Link>
                 )}
                 {hasDirectRequests && (
                     <Link href="/carrier/bookings">
                        <Alert className="bg-blue-50 border-blue-200 cursor-pointer hover:bg-blue-100 transition-colors">
                            <Zap className="h-4 w-4 text-blue-600" />
                            <AlertTitle className="text-blue-700 font-bold">طلب خاص ومباشر</AlertTitle>
                            <AlertDescription className="text-blue-600 text-xs">وصلك طلب خاص من مسافر. لك الأولوية في الرد.</AlertDescription>
                        </Alert>
                     </Link>
                 )}
             </div>
         )}

         {/* 3. Action Section */}
         <section className="space-y-3">
            <div className="flex items-center justify-between">
               <h3 className="text-sm font-bold text-orange-600 flex items-center gap-2"><AlertCircle className="h-4 w-4"/> طلبات تنتظر قرارك</h3>
               {pendingBookings && pendingBookings.length > 0 && <Link href="/carrier/bookings" className="text-xs text-primary hover:underline">عرض الكل</Link>}
            </div>
            
            {loadingInbox ? (
               <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"><Skeleton className="h-40 w-full" /><Skeleton className="h-40 w-full" /></div>
            ) : pendingBookings && pendingBookings.length > 0 ? (
               <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {/* Protocol 88: Slicing to show only top 3 */}
                  {pendingBookings.slice(0, 3).map(booking => (
                     <BookingActionCard 
                        key={booking.id} 
                        booking={booking} 
                        // Protocol 3/3: Delegating logic to the Sovereign Brain
                        onReject={() => handleBookingUpdate(booking.id, 'reject')} 
                        onAccept={() => handleBookingUpdate(booking.id, 'accept')}
                     />
                  ))}
               </div>
            ) : (
               <Alert className="bg-muted/30 border-dashed">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <AlertTitle className="text-sm">لا توجد طلبات معلقة</AlertTitle>
                  <AlertDescription className="text-xs text-muted-foreground">صندوق الوارد نظيف. انتقل إلى <Link href="/carrier/opportunities" className="underline font-medium text-primary">سوق الطلبات</Link> للبحث عن ركاب.</AlertDescription>
               </Alert>
            )}
         </section>

         {loading ? <Skeleton className="h-48 w-full" /> : nextTrip ? (
             <section className="space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2"><Route className="h-4 w-4 text-blue-600"/> الرحلة القادمة</h3>
                <MyTripsList trips={[nextTrip]} isLoading={false} onEdit={handleEditTrip} />
             </section>
         ) : null}
      </div>

      <EditTripDialog isOpen={!!tripToEdit} onOpenChange={(open) => !open && setTripToEdit(null)} trip={tripToEdit} onConfirm={handleConfirmEdit} />
      
      <CarrierTrustSheet 
          isOpen={isMyTrustSheetOpen} 
          onClose={() => setIsMyTrustSheetOpen(false)} 
          carrierId={user?.uid || null} 
      />
    </>
  );
}
