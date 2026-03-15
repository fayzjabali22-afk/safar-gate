
'use client';

import { useState, useCallback } from 'react';
import { useFirestore, useFunctions } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useUserProfile } from '@/hooks/use-user-profile';
import { doc, serverTimestamp, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import type { Trip, Booking } from '@/lib/data';
import { type EditTripFormValues } from '@/components/carrier/edit-trip-dialog';
import { useTranslations } from 'next-intl';

/**
 * @hook useTripActions
 * @description THE DIAMOND STERILIZED OPERATIONAL ENGINE (V10.0 - SCR-895)
 * [PROTOCOL 16]: Sterilized handlers via Consistently Consumed useCallback.
 * [PROTOCOL 88]: Zero-Waste logic for seat management and edits.
 */
export function useTripActions() {
    const firestore = useFirestore();
    const functions = useFunctions();
    const { toast } = useToast();
    const t = useTranslations();
    const tError = useTranslations('errorDictionary');
    const { profile } = useUserProfile();
    const [isProcessing, setIsProcessing] = useState<string | null>(null);

    // [PROTOCOL 16]: Unified Error Resolver
    const resolveSovereignError = useCallback((message: string) => {
        const code = message?.toUpperCase() || 'DEFAULT';
        return tError(code) || tError('DEFAULT');
    }, [tError]);

    const completeTrip = useCallback(async (trip: Trip) => {
        if (!functions || !profile || isProcessing) return;
        setIsProcessing(`complete-${trip.id}`);
        
        try {
            const completeFn = httpsCallable(functions, 'confirmArrivalSovereign');
            await completeFn({ tripId: trip.id });
            toast({ title: t('common.success') });
        } catch (error: any) {
            toast({ variant: "destructive", title: t('common.error'), description: resolveSovereignError(error.message) });
        } finally {
            setIsProcessing(null);
        }
    }, [functions, profile, isProcessing, t, resolveSovereignError, toast]);

    const cancelTrip = useCallback(async (trip: Trip, booking?: Booking): Promise<'initiated' | 'error'> => {
        if (!functions || isProcessing) return 'error';
        const targetId = booking?.id || trip.id;
        setIsProcessing(`cancel-${targetId}`);
        
        try {
            const cancelFn = httpsCallable(functions, 'cancelBookingSovereign');
            await cancelFn({ 
                bookingId: booking?.id || null,
                tripId: !booking ? trip.id : null,
                reason: profile?.role === 'carrier' ? 'إلغاء من طرف الناقل' : 'سحب الطلب سيادياً',
                cancelledBy: profile?.role || 'system'
            });
            toast({ title: t('common.success') });
            return 'initiated';
        } catch (error: any) {
            toast({ variant: "destructive", title: t('common.error'), description: resolveSovereignError(error.message) });
            return 'error';
        } finally {
            setIsProcessing(null);
        }
    }, [functions, profile?.role, isProcessing, t, resolveSovereignError, toast]);

    const editTrip = useCallback(async (trip: Trip, data: EditTripFormValues): Promise<boolean> => {
        if (!firestore || !profile || isProcessing) return false;
        setIsProcessing(`edit-${trip.id}`);
        
        try {
            // [PROTOCOL 88]: Validate capacity locally before firing update
            const bookingsQ = query(collection(firestore, 'bookings'), where('tripId', '==', trip.id), where('status', 'in', ['Confirmed', 'Pending-Payment']));
            const snap = await getDocs(bookingsQ);
            const booked = snap.docs.reduce((acc, d) => acc + (d.data().seats || 0), 0);
            
            if ((booked + data.availableSeats) > (trip.vehicleCapacity || 0)) {
                toast({ variant: 'destructive', title: 'تجاوز السعة', description: `لديك ${booked} مقاعد محجوزة فعلياً.` });
                return false;
            }

            await updateDoc(doc(firestore, 'trips', trip.id), {
                price: data.price,
                availableSeats: data.availableSeats,
                departureDate: data.departureDate.toISOString(),
                updatedAt: serverTimestamp()
            });

            toast({ title: t('common.success') });
            return true;
        } catch (error: any) {
            toast({ variant: "destructive", title: t('common.error'), description: resolveSovereignError(error.message) });
            return false;
        } finally {
            setIsProcessing(null);
        }
    }, [firestore, profile, isProcessing, t, resolveSovereignError, toast]);

    const changeSeats = useCallback(async (trip: Trip, delta: number) => {
        if (!firestore || isProcessing) return;
        const next = (trip.availableSeats || 0) + delta;
        if (next < 0) return;
        
        setIsProcessing(`seats-${trip.id}`);
        try {
            await updateDoc(doc(firestore, 'trips', trip.id), { 
                availableSeats: next,
                updatedAt: serverTimestamp() 
            });
        } catch (error: any) {
            toast({ variant: "destructive", title: t('common.error'), description: resolveSovereignError(error.message) });
        } finally {
            setIsProcessing(null);
        }
    }, [firestore, isProcessing, t, resolveSovereignError, toast]);

    return { isProcessing, completeTrip, cancelTrip, editTrip, changeSeats };
}
