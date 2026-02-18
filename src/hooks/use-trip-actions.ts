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
 * @description SOVEREIGN TRIP ENGINE [STERILIZED CMD-324]
 * Sterilized Logic: Centralized state transitions, seat guards, and haptic feedback.
 */
export function useTripActions() {
    const firestore = useFirestore();
    const router = useRouter();
    const { toast } = useToast();
    const { user } = useUser();
    const { profile } = useUserProfile(user?.uid);
    const [isProcessing, setIsProcessing] = useState<string | null>(null);

    const triggerHaptic = (type: 'success' | 'limit') => {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(type === 'limit' ? [50, 50, 50] : 15);
      }
    };

    const startTrip = async (trip: Trip) => {
        if (!firestore || !user || !profile) return;
        if (profile?.currentActiveTripId) {
           toast({ variant: "destructive", title: "عذراً، لديك رحلة نشطة", description: "يجب إنهاء الرحلة الحالية قبل بدء واحدة جديدة." });
           return;
        }
        setIsProcessing(`start-${trip.id}`);
        try {
          const batch = writeBatch(firestore);
          const tripRef = doc(firestore, 'trips', trip.id);
          const userRef = doc(firestore, 'users', user.uid);
          batch.update(tripRef, { status: 'In-Transit', actualDepartureTime: serverTimestamp(), updatedAt: serverTimestamp() });
          batch.update(userRef, { currentActiveTripId: trip.id, updatedAt: serverTimestamp() });
          
          // [CMD-323] Auto-Cancel unconfirmed bookings to secure manifest
          const pendingSnap = await getDocs(query(collection(firestore, 'bookings'), where('tripId', '==', trip.id), where('status', 'in', ['Pending-Carrier-Confirmation', 'Pending-Payment'])));
          pendingSnap.forEach((bDoc) => batch.update(bDoc.ref, { status: 'Cancelled', cancellationReason: 'تلقائي: بدأت الرحلة قبل إتمام الحجز.', updatedAt: serverTimestamp() }));
          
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

    const changeSeats = async (trip: Trip, change: number) => {
        if (!firestore || !user || !profile) return;
        
        const capacity = trip.vehicleCapacity || profile.vehicleCapacity || 4;
        const snapshot = await getCountFromServer(query(collection(firestore, 'bookings'), where('tripId', '==', trip.id), where('status', 'in', ['Confirmed', 'Completed', 'Rated'])));
        const confirmedCount = snapshot.data().count;
        
        const currentAvailable = trip.availableSeats || 0;
        const nextAvailable = currentAvailable + change;

        // [CMD-324] GHOST SEAT PROTOCOL & GUARDS
        if (change < 0 && currentAvailable <= 0) { 
            triggerHaptic('limit'); 
            return; 
        }
        
        if (change > 0 && (nextAvailable + confirmedCount) > capacity) {
            triggerHaptic('limit');
            toast({ variant: "destructive", title: "تجاوزت سعة المركبة", description: `مركبتك تسع لـ ${capacity} ركاب فقط.` });
            return;
        }

        setIsProcessing(`seat-${trip.id}`);
        try {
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

    return { isProcessing, startTrip, completeTrip, changeSeats, cancelTrip, editTrip };
}
