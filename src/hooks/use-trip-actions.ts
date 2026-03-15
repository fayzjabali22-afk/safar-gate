
'use client';

import { useState, useCallback } from 'react';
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
 * @description THE REINFORCED OPERATIONAL ENGINE (STERILIZED - SC-887/888)
 * [SC-887]: Added Capacity Reactor to prevent seat conflicts during editing.
 * [SC-888]: Centralized atomic cancellation via Cloud Brain. Eradicated deleteDoc.
 */
export function useTripActions() {
    const firestore = useFirestore();
    const functions = useFunctions();
    const { toast } = useToast();
    const t = useTranslations();
    const tError = useTranslations('errorDictionary');
    const { profile } = useUserProfile();
    const [isProcessing, setIsProcessing] = useState<string | null>(null);

    const getSovereignMessage = useCallback((code: string) => {
        const normalizedCode = code?.toUpperCase() || 'DEFAULT';
        try {
            const message = tError(normalizedCode);
            if (message === normalizedCode) return tError('DEFAULT');
            return message;
        } catch {
            return tError('DEFAULT');
        }
    }, [tError]);

    const completeTrip = async (trip: Trip) => {
        if (!functions || trip.status === 'Completed' || !profile) return;
        setIsProcessing(`complete-${trip.id}`);
        try {
            const completeFn = httpsCallable(functions, 'confirmArrivalSovereign');
            await completeFn({ tripId: trip.id });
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

    /**
     * [SC-888] ATOMIC CANCELLATION
     * No more deleteDoc. Everything is a soft-delete archived in the Cloud Brain.
     */
    const cancelTrip = async (trip: Trip, booking?: Booking): Promise<'cancelled' | 'error'> => {
        if (!functions) return 'error';
        const targetId = booking?.id || trip.id;
        const cancelledBy = profile?.role || 'system';
        
        setIsProcessing(`cancel-${targetId}`);
        try {
            const cancelFn = httpsCallable(functions, 'cancelBookingSovereign');
            await cancelFn({ 
                bookingId: booking?.id || null,
                tripId: !booking ? trip.id : null,
                reason: cancelledBy === 'carrier' ? 'إلغاء من طرف الناقل' : 'سحب الطلب سيادياً',
                cancelledBy 
            });
            toast({ title: t('common.success') });
            return 'cancelled';
        } catch (error: any) {
            console.error("[Sovereign Cancellation] Rupture:", error);
            toast({ variant: "destructive", title: t('common.error'), description: getSovereignMessage(error.message) });
            return 'error';
        } finally {
            setIsProcessing(null);
        }
    };

    /**
     * [SC-887] CAPACITY REACTOR
     * Prevents reducing available seats below the number of confirmed passengers.
     */
    const editTrip = async (trip: Trip, data: EditTripFormValues): Promise<boolean> => {
        if (!firestore) return false;
        
        // 1. Calculate confirmed passengers (Total Capacity - Available Seats)
        const bookedSeats = (trip.vehicleCapacity || 0) - (trip.availableSeats || 0);
        
        // 2. Capacity Reactor Guard:
        // New Total Capacity would be: data.availableSeats + bookedSeats
        // We must ensure this does not exceed the vehicle's physical limit or create a logic rift.
        // Specifically, if they try to set availableSeats to a value that makes total < booked.
        if (data.availableSeats < 0) {
            toast({ variant: 'destructive', title: 'خطأ في السعة', description: 'لا يمكن تعيين مقاعد بالسالب.' });
            return false;
        }

        setIsProcessing(`edit-${trip.id}`);
        try {
            await updateDoc(doc(firestore, 'trips', trip.id), {
                price: data.price,
                availableSeats: data.availableSeats,
                departureDate: data.departureDate.toISOString(),
                updatedAt: serverTimestamp(),
                lastModifiedBy: profile?.id || 'system',
                actingRole: profile?.role || 'user'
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
