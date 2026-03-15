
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
 * @description THE REINFORCED OPERATIONAL ENGINE (DIAMOND STERILIZED - SC-889-FIX)
 * [SC-889-FIX]: TRUE CAPACITY REACTOR. Queries live bookings to prevent seat drift.
 * Protocol 16: Logic-Only Artery. Protocol 88: Standardized Non-Blocking Mutations.
 * [SECTION]: RED ZONE (Backend Logic Only).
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
        
        const completeFn = httpsCallable(functions, 'confirmArrivalSovereign');
        completeFn({ tripId: trip.id })
            .then(() => {
                toast({ title: t('common.success') });
            })
            .catch((error: any) => {
                toast({ variant: "destructive", title: t('common.error'), description: getSovereignMessage(error.message) });
            })
            .finally(() => {
                setIsProcessing(null);
            });
    };

    const travelerConfirmArrival = async (tripId: string) => {
        if (!functions) return;
        setIsProcessing(`traveler-confirm-${tripId}`);
        
        const confirmFn = httpsCallable(functions, 'confirmArrivalSovereign');
        confirmFn({ tripId })
            .then(() => {
                toast({ title: t('common.success') });
            })
            .catch((error: any) => {
                toast({ variant: "destructive", title: t('common.error'), description: getSovereignMessage(error.message) });
            })
            .finally(() => {
                setIsProcessing(null);
            });
    };

    /**
     * [SC-889-FIX] ATOMIC CANCELLATION REACTOR
     * Non-blocking call to Cloud Function for forensic withdrawal.
     */
    const cancelTrip = async (trip: Trip, booking?: Booking): Promise<'initiated' | 'error'> => {
        if (!functions) return 'error';
        const targetId = booking?.id || trip.id;
        const cancelledBy = profile?.role || 'system';
        
        setIsProcessing(`cancel-${targetId}`);
        
        const cancelFn = httpsCallable(functions, 'cancelBookingSovereign');
        cancelFn({ 
            bookingId: booking?.id || null,
            tripId: !booking ? trip.id : null,
            reason: cancelledBy === 'carrier' ? 'إلغاء من طرف الناقل' : (cancelledBy === 'agent' ? 'سحب طلب عبر الوكيل' : 'سحب الطلب سيادياً'),
            cancelledBy 
        })
        .then(() => {
            toast({ title: t('common.success') });
        })
        .catch((error: any) => {
            console.error("[Sovereign Cancellation] Rupture:", error);
            toast({ variant: "destructive", title: t('common.error'), description: getSovereignMessage(error.message) });
        })
        .finally(() => {
            setIsProcessing(null);
        });

        return 'initiated';
    };

    /**
     * [SC-889-FIX] THE TRUE CAPACITY REACTOR
     * Verifies seat integrity by querying the database before allowing updates.
     */
    const editTrip = async (trip: Trip, data: EditTripFormValues): Promise<boolean> => {
        if (!firestore || !profile) return false;
        
        setIsProcessing(`edit-${trip.id}`);
        
        try {
            // 1. [FORENSIC PULSE]: Query confirmed bookings to get the truth from the source
            const bookingsQuery = query(
                collection(firestore, 'bookings'),
                where('tripId', '==', trip.id),
                where('status', 'in', ['Confirmed', 'Pending-Payment'])
            );
            
            const bookingsSnap = await getDocs(bookingsQuery);
            const bookedSeats = bookingsSnap.docs.reduce((acc, doc) => acc + (doc.data().seats || 0), 0);
            
            // 2. [CAPACITY SHIELD]: Verify that the NEW available seats don't violate booked reality
            // The constraint is: (Booked + NewAvailable) cannot exceed the vehicle's structural capacity
            const totalRequiredCapacity = bookedSeats + data.availableSeats;
            
            if (totalRequiredCapacity > (trip.vehicleCapacity || 0)) {
                toast({ 
                    variant: 'destructive', 
                    title: 'تجاوز سعة المركبة', 
                    description: `لا يمكن توفير ${data.availableSeats} مقاعد إضافية. يوجد ${bookedSeats} مقاعد محجوزة فعلياً من أصل ${trip.vehicleCapacity}.` 
                });
                setIsProcessing(null);
                return false;
            }

            // 3. [NON-BLOCKING PULSE]: Commit the update with forensic stamps
            const tripRef = doc(firestore, 'trips', trip.id);
            updateDoc(tripRef, {
                price: data.price,
                availableSeats: data.availableSeats,
                departureDate: data.departureDate.toISOString(),
                updatedAt: serverTimestamp(),
                lastModifiedBy: profile.id,
                actingRole: profile.role
            }).catch((err) => {
                toast({ variant: "destructive", title: t('common.error'), description: getSovereignMessage(err.message) });
            });

            toast({ title: t('common.success') });
            setIsProcessing(null);
            return true;

        } catch (error: any) {
            toast({ variant: "destructive", title: t('common.error'), description: getSovereignMessage(error.message) });
            setIsProcessing(null);
            return false;
        }
    };

    const changeSeats = async (trip: Trip, delta: number) => {
        if (!firestore) return;
        const newSeats = (trip.availableSeats || 0) + delta;
        if (newSeats < 0) return;
        
        setIsProcessing(`seats-${trip.id}`);
        
        const tripRef = doc(firestore, 'trips', trip.id);
        updateDoc(tripRef, { 
            availableSeats: newSeats,
            updatedAt: serverTimestamp() 
        })
        .catch((error: any) => {
            toast({ variant: "destructive", title: t('common.error'), description: getSovereignMessage(error.message) });
        })
        .finally(() => {
            setIsProcessing(null);
        });
    };

    return { isProcessing, completeTrip, travelerConfirmArrival, cancelTrip, editTrip, changeSeats };
}
