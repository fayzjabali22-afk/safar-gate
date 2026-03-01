'use client';

import { useState } from 'react';
import { useFirestore, useFunctions } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useUserProfile } from '@/hooks/use-user-profile';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import type { Trip, Booking } from '@/lib/data';
import { type EditTripFormValues } from '@/components/carrier/edit-trip-dialog';
import { useTranslations } from 'next-intl';

/**
 * @hook useTripActions
 * @description THE OPERATIONAL ENGINE (STERILIZED - SC-518)
 * Centralizes trip lifecycle management. Proxy to Sovereign Cloud Brain.
 * SSOT: Delegates complex logic and locks to Backend.
 */
export function useTripActions() {
    const firestore = useFirestore();
    const functions = useFunctions();
    const { toast } = useToast();
    const t = useTranslations();
    const { user, profile } = useUserProfile();
    const [isProcessing, setIsProcessing] = useState<string | null>(null);

    /**
     * @function completeTrip
     * @description Carrier manually finishes the trip. Relying on trigger for lock release.
     */
    const completeTrip = async (trip: Trip) => {
        if (!firestore || !user || trip.status === 'Completed') return;
        setIsProcessing(`complete-${trip.id}`);
        try {
            const tripRef = doc(firestore, 'trips', trip.id);
            await updateDoc(tripRef, { 
                status: 'Completed', 
                completedBy: 'carrier',
                actualArrivalTime: serverTimestamp(),
                updatedAt: serverTimestamp() 
            });
            toast({ title: t('common.success'), description: "تم إنهاء الرحلة بنجاح! ✅" });
        } catch (error) {
            toast({ variant: "destructive", title: t('common.error'), description: t('errors.operationFailed') });
        } finally {
            setIsProcessing(null);
        }
    };

    /**
     * @function travelerConfirmArrival
     * @description Traveler verifies arrival. Atomic release.
     */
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
     * @description Universal Cancellation Pulse (Carrier or Traveler).
     * Now handles both individual booking and whole trip logic.
     */
    const cancelTrip = async (trip: Trip, booking?: Booking): Promise<'cancelled' | 'error'> => {
        if (!functions || !user) return 'error';
        
        const bookingId = booking?.id;
        const cancelledBy = profile?.role === 'carrier' ? 'carrier' : 'traveler';
        
        setIsProcessing(`cancel-${bookingId || trip.id}`);
        
        try {
            const cancelFn = httpsCallable(functions, 'cancelBookingSovereign');
            await cancelFn({ 
                bookingId, 
                reason: cancelledBy === 'carrier' ? 'إلغاء من طرف الناقل' : 'إلغاء من طرف المسافر',
                cancelledBy 
            });
            
            toast({ title: t('common.success'), description: "تم توثيق الإلغاء سيادياً." });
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
            toast({ title: t('common.success'), description: "تم تحديث بيانات الرحلة." });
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
