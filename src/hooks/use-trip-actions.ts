'use client';

import { useState } from 'react';
import { useFirestore, errorEmitter, FirestorePermissionError } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useUserProfile } from '@/hooks/use-user-profile';
import { collection, query, where, serverTimestamp, doc, increment, updateDoc, runTransaction, getDocs, getDoc } from 'firebase/firestore';
import type { Trip } from '@/lib/data';
import { type EditTripFormValues } from '@/components/carrier/edit-trip-dialog';

/**
 * @hook useTripActions
 * @description STERILIZED OPERATIONAL ENGINE (SC-492)
 * Cleaned from duplicate validation and spaghetti logic. 
 * Enforces "One Trip Policy" and "Temporal Safety" via atomic writes.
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
                if (profile?.currentActiveTripId === trip.id) {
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
                t.update(doc(firestore, 'trips', trip.id), { status: 'Cancelled', updatedAt: serverTimestamp() });
                if (profile.currentActiveTripId === trip.id) {
                    t.update(doc(firestore, 'users', user.uid), { currentActiveTripId: null });
                }
            });
            toast({ title: "تم إلغاء الرحلة بنجاح" });
            return 'cancelled';
        } catch (error: any) {
            toast({ variant: "destructive", title: "فشل الإلغاء" });
            return 'error';
        } finally {
            setIsProcessing(null);
        }
    };

    const changeSeats = async (trip: Trip, change: number) => {
        if (!firestore || !user || !profile) return;
        if (change < 0 && (trip.availableSeats || 0) <= 0) return;

        setIsProcessing(`seat-${trip.id}`);
        try {
            const tripRef = doc(firestore, 'trips', trip.id);
            const newCount = (trip.availableSeats || 0) + change;
            const maxCap = profile.vehicleCapacity || 99;

            if (change > 0 && newCount > maxCap) {
                toast({ variant: "destructive", title: "تجاوزت سعة المركبة" });
                return;
            }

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
            const proposedStart = new Date(data.departureDate).getTime();
            const duration = (trip.estimatedDurationHours || 3) * 3600000;
            const buffer = 45 * 60000;

            const otherTrips = await getDocs(query(
                collection(firestore, 'trips'),
                where('carrierId', '==', user.uid),
                where('status', '==', 'Planned'),
                where('__name__', '!=', trip.id)
            ));

            for (const doc of otherTrips.docs) {
                const other = doc.data();
                const start = new Date(other.departureDate).getTime();
                const end = start + ((other.estimatedDurationHours || 3) * 3600000);
                if (proposedStart < (end + buffer) && (proposedStart + duration + buffer) > start) {
                    toast({ variant: "destructive", title: "تعارض زمني", description: "لديك رحلة أخرى في هذا التوقيت." });
                    return false;
                }
            }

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