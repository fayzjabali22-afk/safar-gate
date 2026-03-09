'use client';

import { useState } from 'react';
import { useFirestore, useFunctions } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useUserProfile } from '@/hooks/use-user-profile';
import { doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import type { Trip, Booking } from '@/lib/data';
import { type EditTripFormValues } from '@/components/carrier/edit-trip-dialog';
import { useTranslations } from 'next-intl';

/**
 * @hook useTripActions
 * @description THE OPERATIONAL ENGINE (REINFORCED - SC-806 V5.3)
 * [SC-806 V5.3]: Diamond Alignment with the Sovereign Error Dictionary (SSOT).
 */
export function useTripActions() {
    const firestore = useFirestore();
    const functions = useFunctions();
    const { toast } = useToast();
    const t = useTranslations();
    const tError = useTranslations('errorDictionary');
    const { profile } = useUserProfile();
    const [isProcessing, setIsProcessing] = useState<string | null>(null);

    /**
     * @function getSovereignMessage
     * @description RESOLVES SSOT ERROR CODES (DIAMOND ALIGNMENT)
     */
    const getSovereignMessage = (code: string) => {
        const normalizedCode = code?.toUpperCase() || 'DEFAULT';
        // Try direct lookup
        try {
            const message = tError(normalizedCode);
            // next-intl returns the key if not found, let's check for that
            if (message === normalizedCode) return tError('DEFAULT');
            return message;
        } catch {
            return tError('DEFAULT');
        }
    };

    const completeTrip = async (trip: Trip) => {
        if (!firestore || trip.status === 'Completed' || !profile) return;
        setIsProcessing(`complete-${trip.id}`);
        try {
            const batch = writeBatch(firestore);
            const tripRef = doc(firestore, 'trips', trip.id);
            const userRef = doc(firestore, 'users', profile.id);

            // 1. Finalize Trip History
            batch.update(tripRef, { 
                status: 'Completed', 
                completedBy: 'carrier',
                actualArrivalTime: serverTimestamp(),
                updatedAt: serverTimestamp() 
            });

            // 2. Unlock Carrier Profile (Eradicating Zombie Lock)
            batch.update(userRef, {
                currentActiveTripId: null,
                updatedAt: serverTimestamp()
            });

            await batch.commit();
            toast({ title: t('common.success') });
        } catch (error: any) {
            toast({ variant: "destructive", title: t('common.error'), description: getSovereignMessage(error.message) });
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
            toast({ title: t('common.success') });
        } catch (error: any) {
            toast({ variant: "destructive", title: t('common.error'), description: getSovereignMessage(error.message) });
        } finally {
            setIsProcessing(null);
        }
    };

    const cancelTrip = async (trip: Trip, booking?: Booking): Promise<'cancelled' | 'error'> => {
        if (!functions) return 'error';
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
            toast({ title: t('common.success') });
            return 'cancelled';
        } catch (error: any) {
            toast({ variant: "destructive", title: t('common.error'), description: getSovereignMessage(error.message) });
            return 'error';
        } finally {
            setIsProcessing(null);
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
            toast({ title: t('common.success') });
            return true;
        } catch (error: any) {
            toast({ variant: "destructive", title: t('common.error'), description: getSovereignMessage(error.message) });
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
        } catch (error: any) {
            toast({ variant: "destructive", title: t('common.error'), description: getSovereignMessage(error.message) });
        } finally {
            setIsProcessing(null);
        }
    };

    return { isProcessing, completeTrip, travelerConfirmArrival, cancelTrip, editTrip, changeSeats };
}
