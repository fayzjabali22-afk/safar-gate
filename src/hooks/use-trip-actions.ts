'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useUserProfile } from '@/hooks/use-user-profile';
import { collection, query, where, serverTimestamp, doc, increment, getDocs, writeBatch, runTransaction, updateDoc } from 'firebase/firestore';
import type { Trip } from '@/lib/data';
import { type EditTripFormValues } from '@/components/carrier/edit-trip-dialog';

/**
 * @file src/hooks/use-trip-actions.ts
 * @description SOVEREIGN TRIP STATE MACHINE [CMD-323-ST]
 * Centralized logic for Trip Lifecycle: Start, Complete, Cancel, Edit.
 * Enforces "One Active Trip Rule" and "Manifest Locking".
 * Sterilized: Decoupled from UI components for absolute SSOT.
 */
export function useTripActions() {
    const firestore = useFirestore();
    const router = useRouter();
    const { toast } = useToast();
    const { user } = useUser();
    const { profile } = useUserProfile(user?.uid);
    const [isProcessing, setIsProcessing] = useState<string | null>(null);

    // [CMD-323] Start Logic: Manifest Locking & Geographic Binding
    const startTrip = async (trip: Trip) => {
        if (!firestore || !user || !profile) return;

        if (profile?.currentActiveTripId) {
           toast({
            variant: "destructive",
            title: "عذراً، لديك رحلة نشطة",
            description: "يجب إنهاء الرحلة الحالية قبل بدء واحدة جديدة. (قانون الرحلة الواحدة)"
          });
          return;
        }
    
        setIsProcessing(`start-${trip.id}`);
        try {
          const batch = writeBatch(firestore);
          const tripRef = doc(firestore, 'trips', trip.id);
          const userRef = doc(firestore, 'users', user.uid);
    
          // 1. Lock the Trip
          batch.update(tripRef, {
            status: 'In-Transit',
            actualDepartureTime: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
    
          // 2. Bind the Carrier (Atomic Lock)
          batch.update(userRef, {
            currentActiveTripId: trip.id,
            updatedAt: serverTimestamp()
          });

          // 3. Manifest Locking: Purge pending/unpaid bookings
          const pendingBookingsQuery = query(
              collection(firestore, 'bookings'),
              where('tripId', '==', trip.id),
              where('status', 'in', ['Pending-Carrier-Confirmation', 'Pending-Payment'])
          );
          const pendingSnap = await getDocs(pendingBookingsQuery);
          pendingSnap.forEach((bDoc) => {
              batch.update(bDoc.ref, {
                  status: 'Cancelled',
                  cancellationReason: 'تلقائي: بدأت الرحلة ولم يتم إتمام الحجز قبل الانطلاق.',
                  updatedAt: serverTimestamp()
              });
          });
    
          await batch.commit();
    
          toast({
            title: "تم بدء الرحلة بنجاح 🚀",
            description: "نتمنى لكم طريقاً آمناً. تم إغلاق الحجوزات العالقة وتثبيت المنفست النهائي.",
          });
          
          router.refresh();
          
        } catch (error) {
          console.error("Start Trip Error:", error);
          toast({
            variant: "destructive",
            title: "فشل البدء",
            description: "حدث خطأ تقني أثناء محاولة بدء الرحلة."
          });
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
                
                if (profile?.currentActiveTripId === trip.id) {
                    transaction.update(carrierRef, { currentActiveTripId: null });
                }
            });
            toast({ title: "تم إنهاء الرحلة بنجاح ✅", description: "تم تحرير حسابك لاستقبال رحلات جديدة." });
        } catch (error) {
            toast({ variant: "destructive", title: "فشل إنهاء الرحلة" });
        } finally {
            setIsProcessing(null);
        }
    };

    const changeSeats = async (trip: Trip, change: number) => {
        if (!firestore || !user || !profile) return;
        if (change < 0 && (trip.availableSeats || 0) <= 0) {
            toast({ variant: "destructive", title: "لا يمكن تقليل المقاعد", description: "المقاعد صفر بالفعل." });
            return;
        }
        setIsProcessing(`seat-${trip.id}`);
        try {
            const tripRef = doc(firestore, 'trips', trip.id);
            await updateDoc(tripRef, { availableSeats: increment(change), updatedAt: serverTimestamp() });
            toast({ title: "تم تحديث المقاعد" });
        } catch (error) {
            toast({ variant: "destructive", title: "فشل تعديل المقاعد" });
        } finally {
            setIsProcessing(null);
        }
    };

    const cancelTrip = async (trip: Trip): Promise<'transfer' | 'cancelled' | 'error'> => {
        if (!firestore || !user || !profile) return 'error';
        setIsProcessing(`cancel-${trip.id}`);
        const bookingsQuery = query(collection(firestore, 'bookings'), where('tripId', '==', trip.id), where('status', 'in', ['Confirmed', 'Pending-Payment']));
        try {
            const bookingsSnap = await getDocs(bookingsQuery);
            if (!bookingsSnap.empty) {
                setIsProcessing(null);
                return 'transfer';
            } else {
                await runTransaction(firestore, async (transaction) => {
                    const tripRef = doc(firestore, 'trips', trip.id);
                    const userRef = doc(firestore, 'users', user.uid);
                    transaction.update(tripRef, { status: 'Cancelled', updatedAt: serverTimestamp() });
                    if (profile.currentActiveTripId === trip.id) transaction.update(userRef, { currentActiveTripId: null });
                });
                toast({ title: "تم إلغاء الرحلة الفارغة بنجاح" });
                setIsProcessing(null);
                return 'cancelled';
            }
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
            const tripRef = doc(firestore, 'trips', trip.id);
            await updateDoc(tripRef, {
                ...data,
                departureDate: data.departureDate.toISOString(),
                updatedAt: serverTimestamp(),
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
