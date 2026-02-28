
'use client';

import { useState } from 'react';
import { useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useUserProfile } from '@/hooks/use-user-profile';
import { collection, query, where, serverTimestamp, doc, increment, updateDoc, runTransaction, getDocs } from 'firebase/firestore';
import type { Trip } from '@/lib/data';
import { type EditTripFormValues } from '@/components/carrier/edit-trip-dialog';

/**
 * @hook useTripActions
 * @description THE STERILIZED OPERATIONAL ENGINE (SC-495)
 * Pure logical handler for trip state transitions.
 */
export function useTripActions() {
    const firestore = useFirestore();
    const { toast } = useToast();
    const { user, profile } = useUserProfile();
    const [isProcessing, setIsProcessing] = useState<string | null>(null);

    const completeTrip = async (trip: Trip) => {
        if (!firestore || !user || trip.status === 'Completed') return;
        setIsProcessing(`complete-${trip.id}`);
        try {
            await runTransaction(firestore, async (transaction) => {
                const tripRef = doc(firestore, 'trips', trip.id);
                const carrierRef = doc(firestore, 'users', user.uid);
                transaction.update(tripRef, { status: 'Completed', updatedAt: serverTimestamp() });
                
                const carrierSnap = await transaction.get(carrierRef);
                if (carrierSnap.exists() && carrierSnap.data().currentActiveTripId === trip.id) {
                    transaction.update(carrierRef, { currentActiveTripId: null });
                }
            });
            toast({ title: "تم إنهاء الرحلة بنجاح", description: "أنت الآن متاح لاستلام ركاب جدد." });
        } catch (error) {
            toast({ variant: "destructive", title: "فشل تحديث الحالة" });
        } finally {
            setIsProcessing(null);
        }
    };

    const cancelTrip = async (trip: Trip): Promise<'transfer' | 'cancelled' | 'error'> => {
        if (!firestore || !user || !profile) return 'error';
        setIsProcessing(`cancel-${trip.id}`);
        try {
            const bookingsSnap = await getDocs(query(
                collection(firestore, 'bookings'), 
                where('tripId', '==', trip.id), 
                where('status', 'in', ['Confirmed', 'Pending-Payment'])
            ));

            if (!bookingsSnap.empty) {
                toast({ title: "لديك حجوزات مؤكدة", description: "يجب نقل الركاب لزميل آخر بدلاً من الإلغاء." });
                return 'transfer';
            }

            await runTransaction(firestore, async (t) => {
                const tripRef = doc(firestore, 'trips', trip.id);
                const carrierRef = doc(firestore, 'users', user.uid);
                t.update(tripRef, { status: 'Cancelled', updatedAt: serverTimestamp() });
                
                const carrierSnap = await t.get(carrierRef);
                if (carrierSnap.exists() && carrierSnap.data().currentActiveTripId === trip.id) {
                    t.update(carrierRef, { currentActiveTripId: null });
                }
            });
            toast({ title: "تم إلغاء الرحلة بنجاح" });
            return 'cancelled';
        } catch (error) {
            toast({ variant: "destructive", title: "فشل الإلغاء" });
            return 'error';
        } finally {
            setIsProcessing(null);
        }
    };

    const changeSeats = async (trip: Trip, change: number) => {
        if (!firestore || !user || !profile) return;
        setIsProcessing(`seat-${trip.id}`);
        try {
            const tripRef = doc(firestore, 'trips', trip.id);
            await updateDoc(tripRef, { availableSeats: increment(change), updatedAt: serverTimestamp() });
        } catch (error) {
            toast({ variant: "destructive", title: "خطأ في المزامنة" });
        } finally {
            setIsProcessing(null);
        }
    };

    const editTrip = async (trip: Trip, data: EditTripFormValues): Promise<boolean> => {
        if (!firestore || !user) return false;
        setIsProcessing(`edit-${trip.id}`);
        try {
            await updateDoc(doc(firestore, 'trips', trip.id), {
                ...data,
                departureDate: data.departureDate.toISOString(),
                updatedAt: serverTimestamp()
            });
            toast({ title: "تم التحديث بنجاح" });
            return true;
        } catch (error) {
            toast({ variant: "destructive", title: "فشل التعديل" });
            return false;
        } finally {
            setIsProcessing(null);
        }
    };

    return { isProcessing, completeTrip, changeSeats, cancelTrip, editTrip };
}
