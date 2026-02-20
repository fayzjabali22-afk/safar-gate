'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useUserProfile } from '@/hooks/use-user-profile';
import { collection, query, where, serverTimestamp, doc, increment, getDocs, writeBatch, runTransaction, updateDoc, getCountFromServer } from 'firebase/firestore';
import type { Trip } from '@/lib/data';
import { type EditTripFormValues } from '@/components/carrier/edit-trip-dialog';

/**
 * @file src/hooks/use-trip-actions.ts
 * @description SOVEREIGN TRIP ENGINE [STERILIZED CMD-401]
 * Logic core for state transitions and Atomic Seat Guard.
 * Implements confirmArrival for travelers with Haptic Feedback.
 */
export function useTripActions() {
    const firestore = useFirestore();
    const router = useRouter();
    const { toast } = useToast();
    const { user } = useUser();
    const { profile } = useUserProfile(user?.uid);
    const [isProcessing, setIsProcessing] = useState<string | null>(null);

    const triggerHaptic = (type: 'success' | 'limit' | 'vibrate') => {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        if (type === 'limit') navigator.vibrate([50, 50, 50]);
        else if (type === 'vibrate') navigator.vibrate(50);
        else navigator.vibrate(15);
      }
    };

    const startTrip = async (trip: Trip) => {
        if (!firestore || !user || !profile || profile.currentActiveTripId) return;
        
        setIsProcessing(`start-${trip.id}`);
        try {
          const batch = writeBatch(firestore);
          const tripRef = doc(firestore, 'trips', trip.id);
          const userRef = doc(firestore, 'users', user.uid);
          
          batch.update(tripRef, { status: 'In-Transit', actualDepartureTime: serverTimestamp(), updatedAt: serverTimestamp() });
          batch.update(userRef, { currentActiveTripId: trip.id, updatedAt: serverTimestamp() });
          
          const pendingSnap = await getDocs(query(collection(firestore, 'bookings'), where('tripId', '==', trip.id), where('status', 'in', ['Pending-Carrier-Confirmation', 'Pending-Payment'])));
          pendingSnap.forEach((bDoc) => batch.update(bDoc.ref, { status: 'Cancelled', cancellationReason: 'Auto-cancelled: Trip started.', updatedAt: serverTimestamp() }));
          
          await batch.commit();
          toast({ title: "تم بدء الرحلة بنجاح 🚀" });
          router.refresh();
        } catch (error) {
          toast({ variant: "destructive", title: "فشل البدء" });
        } finally {
          setIsProcessing(null);
        }
    };

    const completeTrip = async (trip: Trip) => {
        if (!firestore || !user || trip.status === 'Completed') return;
        setIsProcessing(`complete-${trip.id}`);
        try {
            await runTransaction(firestore, async (transaction) => {
                const tripRef = doc(firestore, 'trips', trip.id);
                const carrierRef = doc(firestore, 'users', user.uid);
                transaction.update(tripRef, { status: 'Completed', updatedAt: serverTimestamp() });
                if (profile?.currentActiveTripId === trip.id) transaction.update(carrierRef, { currentActiveTripId: null });
            });
            toast({ title: "تم إنهاء الرحلة بنجاح ✅" });
        } catch (error) {
            toast({ variant: "destructive", title: "فشل إنهاء الرحلة" });
        } finally {
            setIsProcessing(null);
        }
    };

    const confirmArrival = async (bookingId: string, tripId: string, seatsToRelease: number) => {
        if (!firestore || !user || !bookingId || !tripId) return;
        setIsProcessing(`arrival-${bookingId}`);
        try {
            const batch = writeBatch(firestore);
            
            // 1. Lock traveler ticket (Status Lock)
            const bookingRef = doc(firestore, 'bookings', bookingId);
            batch.update(bookingRef, { 
                status: 'Completed',
                reviewStatus: 'Pending',
                updatedAt: serverTimestamp() 
            });

            // 2. Release carrier seats (Resource Efficiency)
            const tripRef = doc(firestore, 'trips', tripId);
            batch.update(tripRef, {
                availableSeats: increment(seatsToRelease),
                updatedAt: serverTimestamp()
            });

            await batch.commit();
            triggerHaptic('vibrate');
            
            toast({
                title: "حمد لله على السلامة! 🛬",
                description: "تم تأكيد وصولك بنجاح. يرجى تقييم الكابتن الآن.",
            });
        } catch (error) {
            console.error("[SC-401] Arrival Error:", error);
            toast({ variant: "destructive", title: "فشل تأكيد الوصول" });
        } finally {
            setIsProcessing(null);
        }
    };

    const changeSeats = async (trip: Trip, change: number) => {
        if (!firestore || !user || !profile) return;
        
        setIsProcessing(`seat-${trip.id}`);
        try {
            const capacity = trip.vehicleCapacity || profile.vehicleCapacity || 4;
            const snapshot = await getCountFromServer(query(
                collection(firestore, 'bookings'), 
                where('tripId', '==', trip.id), 
                where('status', 'in', ['Confirmed', 'Completed', 'Rated'])
            ));
            
            const confirmedCount = snapshot.data().count;
            const currentAvailable = trip.availableSeats || 0;
            const nextAvailable = currentAvailable + change;

            if (change < 0 && currentAvailable <= 0) { 
                triggerHaptic('limit'); 
                setIsProcessing(null);
                return; 
            }
            
            if (change > 0 && (nextAvailable + confirmedCount) > capacity) {
                triggerHaptic('limit');
                toast({ variant: "destructive", title: "عفواً، تجاوزت سعة المركبة القصوى!" });
                setIsProcessing(null);
                return;
            }

            await updateDoc(doc(firestore, 'trips', trip.id), { 
                availableSeats: increment(change), 
                updatedAt: serverTimestamp() 
            });
            triggerHaptic('success');
        } catch (error) {
            toast({ variant: "destructive", title: "فشل تحديث السعة" });
        } finally {
            setIsProcessing(null);
        }
    };

    const cancelTrip = async (trip: Trip): Promise<'transfer' | 'cancelled' | 'error'> => {
        if (!firestore || !user || !profile) return 'error';
        setIsProcessing(`cancel-${trip.id}`);
        try {
            const bookingsSnap = await getDocs(query(collection(firestore, 'bookings'), where('tripId', '==', trip.id), where('status', 'in', ['Confirmed', 'Pending-Payment'])));
            if (!bookingsSnap.empty) { setIsProcessing(null); return 'transfer'; }
            
            await runTransaction(firestore, async (transaction) => {
                const tripRef = doc(firestore, 'trips', trip.id);
                const userRef = doc(firestore, 'users', user.uid);
                transaction.update(tripRef, { status: 'Cancelled', updatedAt: serverTimestamp() });
                if (profile.currentActiveTripId === trip.id) transaction.update(userRef, { currentActiveTripId: null });
            });
            
            toast({ title: "تم إلغاء الرحلة بنجاح" });
            setIsProcessing(null);
            return 'cancelled';
        } catch (error) {
            toast({ variant: "destructive", title: "فشل الإلغاء" });
            setIsProcessing(null);
            return 'error';
        }
    };

    const editTrip = async (trip: Trip, data: EditTripFormValues): Promise<boolean> => {
        if (!firestore) return false;
        setIsProcessing(`edit-${trip.id}`);
        try {
            await updateDoc(doc(firestore, 'trips', trip.id), { 
                ...data, 
                departureDate: data.departureDate.toISOString(), 
                updatedAt: serverTimestamp() 
            });
            toast({ title: "تم تحديث الرحلة" });
            return true;
        } catch (error) {
            toast({ variant: "destructive", title: "فشل تعديل الرحلة" });
            return false;
        } finally {
            setIsProcessing(null);
        }
    };

    return { isProcessing, startTrip, completeTrip, changeSeats, cancelTrip, editTrip, confirmArrival };
}
