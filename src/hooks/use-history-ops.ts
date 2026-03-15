'use client';

import { useState } from 'react';
import { useFirestore, useFunctions } from '@/firebase';
import { doc, serverTimestamp, collection, runTransaction, updateDoc, deleteDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { useToast } from '@/hooks/use-toast';
import { getErrorMessage } from '@/lib/error-dictionary'; // [P20] Immunity
import type { Trip, Offer, Booking } from '@/lib/data';

/**
 * @hook useHistoryOps
 * @description PROTOCOL P18: Logic extracted from HistoryPage.
 * Handles all Sovereign cloud mutations (Accept, Pay, Cancel, Withdraw).
 * Protocol 16: Sterilized. Protocol 20: Digital Immune System.
 */
export function useHistoryOps(user: any) {
    const firestore = useFirestore();
    const functions = useFunctions();
    const { toast } = useToast();

    const [isProcessingOffer, setIsProcessingOffer] = useState(false);
    const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
    const [isCancelling, setIsCancelling] = useState(false);

    /**
     * Executes an Atomic Transaction to accept a carrier's offer.
     */
    const handleAcceptOffer = async (trip: Trip, offer: Offer, onSuccess: () => void) => {
        if (!firestore || !user) return;
        setIsProcessingOffer(true);
        try {
            await runTransaction(firestore, async (transaction) => {
                const tripRef = doc(firestore, 'trips', trip.id);
                const offerRef = doc(firestore, 'trips', trip.id, 'offers', offer.id);
                const bookingRef = doc(collection(firestore, 'bookings'));
                
                transaction.update(tripRef, { 
                    status: 'Pending-Carrier-Confirmation', 
                    carrierId: offer.carrierId, 
                    price: offer.price, 
                    currency: offer.currency, 
                    acceptedOfferId: offer.id, 
                    updatedAt: serverTimestamp() 
                });
                
                transaction.update(offerRef, { status: 'Accepted' });
                
                transaction.set(bookingRef, { 
                    id: bookingRef.id, 
                    tripId: trip.id, 
                    userId: user.uid, 
                    carrierId: offer.carrierId, 
                    seats: trip.passengers || 1, 
                    status: 'Pending-Carrier-Confirmation', 
                    totalPrice: offer.price, 
                    currency: offer.currency, 
                    passengersDetails: trip.passengersDetails || [], 
                    createdAt: serverTimestamp(), 
                    updatedAt: serverTimestamp() 
                });
            });
            toast({ title: "تم قبول العرض بنجاح! 🎉" });
            onSuccess();
        } catch (error: any) {
            toast({ variant: "destructive", title: getErrorMessage(error, "فشل قبول العرض") });
        } finally {
            setIsProcessingOffer(false);
        }
    };

    /**
     * Confirms the payment of the deposit directly to the carrier.
     */
    const handleConfirmPayment = async (booking: Booking, onSuccess: () => void) => {
        if (!firestore) return;
        setIsConfirmingPayment(true);
        try {
            const bookingRef = doc(firestore, 'bookings', booking.id);
            await updateDoc(bookingRef, { status: 'Confirmed', updatedAt: serverTimestamp() });
            toast({ title: "تم تأكيد الحجز!" });
            onSuccess();
        } catch (error: any) {
            toast({ variant: "destructive", title: getErrorMessage(error, "فشل الدفع") });
        } finally {
            setIsConfirmingPayment(false);
        }
    };

    /**
     * Invokes the Sovereign Cloud Function to cancel a booking.
     */
    const handleConfirmCancellation = async (booking: Booking, reason: string, onSuccess: () => void) => {
        if (!functions) return;
        setIsCancelling(true);
        try {
            const cancelFn = httpsCallable(functions, 'cancelBookingSovereign');
            await cancelFn({ bookingId: booking.id, reason, cancelledBy: 'traveler' });
            toast({ title: 'تم إلغاء الحجز بنجاح ✅' });
            onSuccess();
        } catch (error: any) {
            toast({ variant: 'destructive', title: getErrorMessage(error, "فشل الإلغاء") });
        } finally {
            setIsCancelling(false);
        }
    };

    /**
     * Withdraws a trip request from the marketplace.
     */
    const handleWithdrawRequest = async (tripId: string) => {
        if (!firestore || !user) return;
        if (!confirm('هل أنت متأكد من رغبتك في سحب هذا الطلب؟')) return;
        try {
            await deleteDoc(doc(firestore, 'trips', tripId));
            await updateDoc(doc(firestore, 'users', user.uid), { activeIntentId: null });
            toast({ title: "تم سحب الطلب بنجاح" });
        } catch (error: any) {
            toast({ variant: "destructive", title: getErrorMessage(error, "فشل سحب الطلب") });
        }
    };

    return {
        isProcessingOffer,
        isConfirmingPayment,
        isCancelling,
        handleAcceptOffer,
        handleConfirmPayment,
        handleConfirmCancellation,
        handleWithdrawRequest
    };
}
