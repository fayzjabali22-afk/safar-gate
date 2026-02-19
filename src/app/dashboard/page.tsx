'use client';

/**
 * @file src/app/dashboard/page.tsx
 * @description SOVEREIGN TRAVELER COMMAND CENTER [STERILIZED CMD-355]
 * Unified Search & Booking Engine. 
 * Features:
 * - [CMD-355] Deep Guard: Prevents bookings on trips with missing carrier data.
 * - [PROTOCOL 16] Sterilized: Removed dead imports and redundant logic.
 * - [PROTOCOL 88] Atomic Sync: Using arrayUnion for race-condition-free updates.
 */

import { useState } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { doc, setDoc, collection, serverTimestamp, updateDoc, arrayUnion } from 'firebase/firestore';
import { SearchSection } from '@/components/traveler/dashboard/search-section';
import { ScheduledTripCard } from '@/components/scheduled-trip-card';
import { BookingDialog } from '@/components/booking-dialog';
import { RequestDialog } from '@/components/requests/request-dialog';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import type { Trip, PassengerDetails } from '@/lib/data';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Ghost, MapPinned, Info } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function DashboardPage() {
  const { user } = useUser();
  const { profile, userProfileRef } = useUserProfile(user?.uid);
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();

  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  
  // Booking Logic States
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  
  // Request Logic States
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const [searchParams, setSearchParams] = useState<any>(null);

  const handleBookNow = (trip: Trip) => {
    if (!user) {
      toast({ title: "يرجى تسجيل الدخول", description: "يجب أن تكون مسجلاً لتتمكن من الحجز.", variant: "destructive" });
      router.push('/login?role=traveler');
      return;
    }

    // [CMD-355] SOVEREIGN GUARD: Prevent booking on trips without a valid carrierId
    if (!trip.carrierId) {
      toast({ 
        variant: "destructive", 
        title: "عفواً، الرحلة غير متاحة", 
        description: "بيانات الناقل لهذه الرحلة غير مكتملة حالياً. يرجى اختيار رحلة أخرى.",
      });
      return;
    }

    setSelectedTrip(trip);
    setIsBookingOpen(true);
  };

  const handleConfirmBooking = async (passengers: PassengerDetails[]) => {
    if (!firestore || !user || !selectedTrip || !userProfileRef) return;

    // [CMD-355] DEEP GUARD: Strict validation to prevent corrupt data injection
    if (!selectedTrip.carrierId) {
      toast({ variant: 'destructive', title: 'خطأ في النظام', description: 'بيانات الناقل مفقودة، يرجى تحديث الصفحة والمحاولة مجدداً.' });
      return;
    }

    try {
      const bookingRef = doc(collection(firestore, 'bookings'));
      const totalPrice = (selectedTrip.price || 0) * passengers.length;

      const bookingData = {
        id: bookingRef.id,
        tripId: selectedTrip.id,
        userId: user.uid,
        carrierId: selectedTrip.carrierId,
        seats: passengers.length,
        passengersDetails: passengers,
        status: 'Pending-Carrier-Confirmation',
        totalPrice,
        currency: selectedTrip.currency || 'JOD',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(bookingRef, bookingData);
      
      // [PROTOCOL 16 & 88] Atomic Sync: Using arrayUnion to prevent data loss in race conditions
      await updateDoc(doc(firestore, 'trips', selectedTrip.id), {
        bookingIds: arrayUnion(bookingRef.id)
      });

      toast({ title: "تم إرسال طلب الحجز بنجاح ✅", description: "بانتظار موافقة الناقل الآن." });
      setIsBookingOpen(false);
      router.push('/history');
    } catch (error) {
      toast({ variant: 'destructive', title: "فشل الحجز", description: "حدث خطأ غير متوقع." });
    }
  };

  return (
    <main className="min-h-screen bg-background pb-24" dir="rtl">
      {/* Header Banner */}
      <div className="bg-primary pb-32 pt-10 px-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 opacity-10"><MapPinned className="h-64 w-64 rotate-12" /></div>
        <div className="container mx-auto max-w-5xl text-center relative z-10">
          <h1 className="text-4xl font-black text-secondary mb-2">سفريات</h1>
          <p className="text-secondary/80 font-bold">رادارك الذكي للرحلات الدولية</p>
        </div>
      </div>

      <div className="container mx-auto max-w-2xl px-4 -mt-20 relative z-20 space-y-6">
        <SearchSection 
          setTrips={setTrips} 
          setLoading={setLoading} 
          setHasSearched={setHasSearched} 
          loading={loading}
          onSearchExecuted={(params) => setSearchParams(params)}
        />

        <div className="space-y-4">
          {hasSearched && trips.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center py-16 text-center bg-card/30 rounded-3xl border-2 border-dashed">
              <Ghost className="h-12 w-12 text-muted-foreground opacity-20 mb-4" />
              <h3 className="font-bold text-lg">لا توجد رحلات مجدولة حالياً</h3>
              <p className="text-sm text-muted-foreground mb-6">هل ترغب في نشر طلبك للسوق العام؟</p>
              <button 
                onClick={() => setIsRequestOpen(true)}
                className="bg-accent text-accent-foreground px-6 py-2 rounded-full font-bold shadow-lg active:scale-95 transition-transform"
              >
                انشر طلبي الآن 🚀
              </button>
            </div>
          )}

          {trips.map((trip) => (
              <ScheduledTripCard 
                key={trip.id} 
                trip={trip} 
                onBookNow={handleBookNow} 
                context="dashboard" 
              />
          ))}
        </div>

        {hasSearched && trips.length > 0 && !loading && (
            <Alert className="bg-muted/50 border-primary/10">
                <Info className="h-4 w-4" />
                <AlertTitle className="text-xs font-bold">لم تجد الموعد المناسب؟</AlertTitle>
                <AlertDescription className="text-[10px]">
                    يمكنك دائماً <button onClick={() => setIsRequestOpen(true)} className="text-primary font-black underline">نشر طلب خاص</button> لاستلام عروض حصرية من الناقلين.
                </AlertDescription>
            </Alert>
        )}
      </div>

      {/* Booking Flow */}
      {selectedTrip && (
        <BookingDialog
          isOpen={isBookingOpen}
          onOpenChange={setIsBookingOpen}
          trip={selectedTrip}
          seatCount={1} // Default to 1 for quick booking, can be expanded
          onConfirm={handleConfirmBooking}
        />
      )}

      {/* Request Flow */}
      {searchParams && (
        <RequestDialog 
          isOpen={isRequestOpen}
          onOpenChange={setIsRequestOpen}
          searchParams={{
            ...searchParams,
            requestType: 'General'
          }}
          onSuccess={() => {
            toast({ title: "تم نشر طلبك في السوق بنجاح 🌍" });
            router.push('/history');
          }}
        />
      )}
    </main>
  );
}
