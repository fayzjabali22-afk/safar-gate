'use client';
import { useMemo } from 'react';
import { useUser, useFirestore, useCollection, useFunctions } from '@/firebase';
import { collection, query, where, orderBy, doc, updateDoc, serverTimestamp, arrayUnion, writeBatch, getDocs } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { useToast } from '@/hooks/use-toast';
import type { Booking, Trip, TransferRequest } from '@/lib/data';

/**
 * @file src/hooks/use-carrier-inbox.ts
 * @description CARRIER INBOX ENGINE [STERILIZED CMD-330]
 * Sovereign Guard: Ensures original carrier release during transfers.
 * Unified Logic for Transfers, Bookings, and Requests.
 */
export function useCarrierInbox() {
  const { user } = useUser();
  const firestore = useFirestore();
  const functions = useFunctions();
  const { toast } = useToast();

  const queryConstraints = useMemo(() => {
    if (!user?.uid || !firestore) return null;
    return {
      bookings: query(collection(firestore, 'bookings'), where('carrierId', '==', user.uid), where('status', '==', 'Pending-Carrier-Confirmation'), orderBy('createdAt', 'desc')),
      direct: query(collection(firestore, 'trips'), where('targetCarrierId', '==', user.uid), where('requestType', '==', 'Direct'), where('status', '==', 'Awaiting-Offers'), orderBy('createdAt', 'desc')),
      transfers: query(collection(firestore, 'transferRequests'), where('toCarrierId', '==', user.uid), where('status', '==', 'pending'), orderBy('createdAt', 'desc'))
    };
  }, [user, firestore]);

  const { data: bookings, isLoading: loadBookings } = useCollection<Booking>(queryConstraints?.bookings);
  const { data: directTrips, isLoading: loadDirect } = useCollection<Trip>(queryConstraints?.direct);
  const { data: transfers, isLoading: loadTransfers } = useCollection<TransferRequest>(queryConstraints?.transfers);

  const loading = loadBookings || loadDirect || loadTransfers;

  const handleBookingUpdate = async (bookingId: string, action: 'accept' | 'reject'): Promise<boolean> => {
      if (!firestore || !functions) return false;
      
      if (action === 'reject') {
          try {
              await updateDoc(doc(firestore, 'bookings', bookingId), { status: 'Cancelled', cancelledBy: 'carrier', cancellationReason: 'Rejected', updatedAt: serverTimestamp() });
              toast({ title: 'تم رفض الحجز ❌' });
              return true;
          } catch { return false; }
      }
      
      if (action === 'accept') {
          const acceptFn = httpsCallable(functions, 'acceptBookingSafe');
          try {
            await acceptFn({ bookingId });
            toast({ title: 'تم قبول الرحلة بنجاح ✅' });
            return true;
          } catch (error: any) {
            toast({ variant: 'destructive', title: 'خطأ', description: error.message.includes('SUBSCRIPTION_EXPIRED') ? 'انتهت الباقة. يرجى التجديد.' : 'حدث خطأ.' });
            return false;
          }
      }
      return false;
  };
  
  const handleAcceptTransfer = async (request: TransferRequest) => {
      if (!firestore || !user) return;
      try {
          const bookingsSnap = await getDocs(query(collection(firestore, 'bookings'), where('tripId', '==', request.originalTripId), where('status', 'in', ['Confirmed', 'Pending-Payment'])));
          const batch = writeBatch(firestore);

          // [SOVEREIGN GUARD CMD-330]: Release the original carrier to allow them to take new jobs.
          batch.update(doc(firestore, 'users', request.fromCarrierId), { currentActiveTripId: null, updatedAt: serverTimestamp() });
          
          batch.update(doc(firestore, 'trips', request.originalTripId), { carrierId: user.uid, transferStatus: 'Transferred', originalCarrierId: request.fromCarrierId, updatedAt: serverTimestamp() });
          batch.update(doc(firestore, 'transferRequests', request.id), { status: 'accepted', updatedAt: serverTimestamp() });
          batch.update(doc(firestore, 'chats', request.originalTripId), { participants: arrayUnion(user.uid) });
          
          const sysMsgRef = doc(collection(firestore, 'chats', request.originalTripId, 'messages'));
          batch.set(sysMsgRef, { content: `⚠️ إشعار سيادي: انتقلت أمانة الرحلة للكابتن الجديد.`, type: 'system', senderId: 'system', timestamp: serverTimestamp() });

          bookingsSnap.docs.forEach((b) => batch.update(b.ref, { carrierId: user.uid, updatedAt: serverTimestamp() }));

          await batch.commit();
          toast({ title: "تم النقل بنجاح 🔄" });
      } catch (error) {
          toast({ variant: "destructive", title: "فشل النقل" });
      }
  };
  
  return { bookings, directTrips, transfers, loading, handleAcceptTransfer, handleBookingUpdate };
}
