'use client';

import { useState } from 'react';
import { useFirestore, useFunctions } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useUserProfile } from '@/hooks/use-user-profile';
import { doc, serverTimestamp, runTransaction, updateDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import type { Trip, Booking } from '@/lib/data';
import { type EditTripFormValues } from '@/components/carrier/edit-trip-dialog';
import { useTranslations } from 'next-intl';

/**
 * @hook useTripActions
 * @description THE OPERATIONAL ENGINE (STERILIZED - SC-517)
 * Centralizes trip lifecycle management. Optimized for Protocol 88 ($0 Latency).
 * SSOT: Delegates complex logic to Sovereign Cloud Brain.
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
                    completedBy: 'carrier',
                    actualArrivalTime: serverTimestamp(),
                    updatedAt: serverTimestamp() 
                });
                
                transaction.update(carrierRef, { currentActiveTripId: null });
            });
            toast({ title: t('common.success'), description: "تم إنهاء الرحلة وتصفير القفل الجغرافي بنجاح! ✅" });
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

    /**
     * @function cancelTrip
     * @description SOVEREIGN-ord-517: Atomic Cloud Cancellation
     */
    const cancelTrip = async (trip: Trip, booking?: Booking): Promise<'cancelled' | 'error'> => {
        if (!functions || !user) return 'error';
        
        const bookingId = booking?.id || (trip as any).id; // Fallback for various data shapes
        setIsProcessing(`cancel-${bookingId}`);
        
        try {
            const cancelFn = httpsCallable(functions, 'cancelBookingSovereign');
            await cancelFn({ 
                bookingId, 
                reason: 'Cancelled by User (Arterial Sync)',
                cancelledBy: 'traveler' 
            });
            
            toast({ title: t('common.success'), description: t('history.toasts.cancelledTitle') });
            return 'cancelled';
        } catch (error: any) {
            console.error('[cancelTrip]', error);
            toast({ variant: "destructive", title: t('common.error'), description: error.message || t('errors.operationFailed') });
            return 'error';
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

    const changeSeats = async (trip: Trip, delta: number) => {
        if (!firestore) return;
        const newSeats = (trip.availableSeats || 0) + delta;
        if (newSeats < 0) return;
        setIsProcessing(`seats-${trip.id}`);
        try {
            await updateDoc(doc(firestore, 'trips', trip.id), { 
                availableSeats: newSeats,
                updatedAt: serverTimestamp() 
            });
        } finally {
            setIsProcessing(null);
        }
    };

    return { isProcessing, completeTrip, travelerConfirmArrival, cancelTrip, editTrip, changeSeats };
}