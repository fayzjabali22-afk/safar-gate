'use client';

import { useState } from 'react';
import { useFirestore, useFunctions } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useUserProfile } from '@/hooks/use-user-profile';
import { collection, query, where, serverTimestamp, doc, increment, updateDoc, runTransaction, getDocs } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import type { Trip } from '@/lib/data';
import { type EditTripFormValues } from '@/components/carrier/edit-trip-dialog';
import { useTranslations } from 'next-intl';

/**
 * @hook useTripActions
 * @description THE OPERATIONAL ENGINE (STERILIZED - SC-513)
 * يدير العمليات الميدانية للناقل والمسافر مع الحفاظ على القواعد السيادية.
 */
export function useTripActions() {
    const firestore = useFirestore();
    const functions = useFunctions();
    const { toast } = useToast();
    const t = useTranslations();
    const { user } = useUserProfile();
    const [isProcessing, setIsProcessing] = useState<string | null>(null);

    const completeTrip = async (trip: Trip) => {
        if (!firestore || !user || trip.status === 'Completed') return;
        setIsProcessing(`complete-${trip.id}`);
        try {
            await runTransaction(firestore, async (transaction) => {
                const tripRef = doc(firestore, 'trips', trip.id);
                const carrierRef = doc(firestore, 'users', user.uid);
                
                transaction.update(tripRef, { 
                    status: 'Completed', 
                    actualArrivalTime: serverTimestamp(),
                    updatedAt: serverTimestamp() 
                });
                
                transaction.update(carrierRef, { currentActiveTripId: null });
            });
            toast({ title: t('common.success'), description: t('myTripsList.completeTrip') });
        } catch (error) {
            toast({ variant: "destructive", title: t('common.error'), description: t('errors.operationFailed') });
        } finally {
            setIsProcessing(null);
        }
    };

    const travelerConfirmArrival = async (tripId: string) => {
        if (!functions) return;
        setIsProcessing(`traveler-confirm-${tripId}`);
        try {
            const confirmFn = httpsCallable(functions, 'confirmArrivalSovereign');
            await confirmFn({ tripId });
            toast({ title: t('common.success'), description: "تم توثيق وصولك وتحرير المسار بنجاح! ✅" });
        } catch (error: any) {
            toast({ variant: "destructive", title: t('common.error'), description: error.message || t('errors.operationFailed') });
        } finally {
            setIsProcessing(null);
        }
    };

    const cancelTrip = async (trip: Trip): Promise<'transfer' | 'cancelled' | 'error'> => {
        if (!firestore || !user) return 'error';
        setIsProcessing(`cancel-${trip.id}`);
        try {
            const bookingsSnap = await getDocs(query(
                collection(firestore, 'bookings'), 
                where('tripId', '==', trip.id), 
                where('status', 'in', ['Confirmed', 'Pending-Payment'])
            ));

            if (!bookingsSnap.empty) {
                return 'transfer';
            }

            await runTransaction(firestore, async (tRef) => {
                const tripRef = doc(firestore, 'trips', trip.id);
                const carrierRef = doc(firestore, 'users', user.uid);
                tRef.update(tripRef, { status: 'Cancelled', updatedAt: serverTimestamp() });
                tRef.update(carrierRef, { currentActiveTripId: null });
            });
            toast({ title: t('common.success'), description: t('history.toasts.cancelledTitle') });
            return 'cancelled';
        } catch (error) {
            toast({ variant: "destructive", title: t('common.error'), description: t('errors.operationFailed') });
            return 'error';
        } finally {
            setIsProcessing(null);
        }
    };

    const changeSeats = async (trip: Trip, change: number) => {
        if (!firestore || !user) return;
        setIsProcessing(`seat-${trip.id}`);
        try {
            const tripRef = doc(firestore, 'trips', trip.id);
            await updateDoc(tripRef, { availableSeats: increment(change), updatedAt: serverTimestamp() });
        } catch (error) {
            toast({ variant: "destructive", title: t('common.error'), description: t('errors.networkError') });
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
            toast({ title: t('common.success'), description: t('carrier.tripUpdatedDesc') });
            return true;
        } catch (error) {
            toast({ variant: "destructive", title: t('common.error'), description: t('errors.operationFailed') });
            return false;
        } finally {
            setIsProcessing(null);
        }
    };

    return { isProcessing, completeTrip, travelerConfirmArrival, changeSeats, cancelTrip, editTrip };
}
