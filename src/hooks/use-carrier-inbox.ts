'use client';
import { useMemo } from 'react';
import { useUser, useFirestore, useCollection, useFunctions } from '@/firebase';
import { collection, query, where, orderBy, doc, updateDoc, serverTimestamp, arrayUnion, writeBatch, getDocs } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { useToast } from '@/hooks/use-toast';
import type { Booking, Trip, TransferRequest } from '@/lib/data';

export function useCarrierInbox() {
  const { user } = useUser();
  const firestore = useFirestore();
  const functions = useFunctions();
  const { toast } = useToast();

  const bookingReqQuery = useMemo(() => {
    if (!user?.uid || !firestore) return null;
    return query(
      collection(firestore, 'bookings'),
      where('carrierId', '==', user.uid),
      where('status', '==', 'Pending-Carrier-Confirmation'),
      orderBy('createdAt', 'desc')
    );
  }, [user, firestore]);

  const directReqQuery = useMemo(() => {
    if (!user?.uid || !firestore) return null;
    return query(
      collection(firestore, 'trips'),
      where('targetCarrierId', '==', user.uid),
      where('requestType', '==', 'Direct'),
      where('status', '==', 'Awaiting-Offers'),
      orderBy('createdAt', 'desc')
    );
  }, [user, firestore]);

  const transferReqQuery = useMemo(() => {
    if (!user?.uid || !firestore) return null;
    return query(
      collection(firestore, 'transferRequests'),
      where('toCarrierId', '==', user.uid),
      where('status', '==', 'pending'),
      orderBy('createdAt', 'desc')
    );
  }, [user, firestore]);

  const { data: bookings, isLoading: loadBookings } = useCollection<Booking>(bookingReqQuery);
  const { data: directTrips, isLoading: loadDirect } = useCollection<Trip>(directReqQuery);
  const { data: transfers, isLoading: loadTransfers } = useCollection<TransferRequest>(transferReqQuery);

  const loading = loadBookings || loadDirect || loadTransfers;

  const handleBookingUpdate = async (bookingId: string, action: 'accept' | 'reject'): Promise<boolean> => {
      if (!firestore || !functions) return false;
      
      if (action === 'reject') {
          const bookingRef = doc(firestore, 'bookings', bookingId);
          try {
              await updateDoc(bookingRef, { status: 'Cancelled', cancelledBy: 'carrier', cancellationReason: 'Rejected by carrier', updatedAt: serverTimestamp() });
              toast({ title: 'تم رفض الحجز ❌' });
              return true;
          } catch (error) {
              toast({ variant: 'destructive', title: 'فشل العملية' });
              return false;
          }
      }
      
      if (action === 'accept') {
          const acceptFn = httpsCallable(functions, 'acceptBookingSafe');
          try {
            await acceptFn({ bookingId: bookingId });
            toast({ title: 'تم قبول الرحلة بنجاح ✅', className: 'bg-green-50 text-green-800' });
            return true;
          } catch (error: any) {
            if (error.message.includes('SUBSCRIPTION_EXPIRED')) {
               toast({ 
                   variant: 'destructive', 
                   title: 'عفواً كابتن 🛑', 
                   description: 'انتهت باقتك واستنفذت رصيد الطوارئ. يرجى التجديد للمتابعة.' 
               });
            } else {
               toast({ variant: 'destructive', title: 'خطأ', description: 'حدث خطأ أثناء المعالجة.' });
            }
            return false;
          }
      }
      return false;
  };
  
  const handleAcceptTransfer = async (request: TransferRequest) => {
      if (!firestore || !user) return;
      try {
          const bookingsQuery = query(
              collection(firestore, 'bookings'), 
              where('tripId', '==', request.originalTripId),
              where('status', '==', 'Confirmed')
          );
          const bookingsSnap = await getDocs(bookingsQuery);
          const batch = writeBatch(firestore);

          // SOVEREIGN INJECTION: Release the original carrier from their active trip lock.
          const fromCarrierRef = doc(firestore, 'users', request.fromCarrierId);
          batch.update(fromCarrierRef, { currentActiveTripId: null });

          const tripRef = doc(firestore, 'trips', request.originalTripId);
          batch.update(tripRef, { 
               carrierId: user.uid, 
               transferStatus: 'Transferred',
               originalCarrierId: request.fromCarrierId 
           });
          const reqRef = doc(firestore, 'transferRequests', request.id);
          batch.update(reqRef, { status: 'accepted', updatedAt: serverTimestamp() });
          const chatRef = doc(firestore, 'chats', request.originalTripId);
          batch.update(chatRef, { participants: arrayUnion(user.uid) });
          const sysMsgRef = doc(collection(firestore, 'chats', request.originalTripId, 'messages'));
          batch.set(sysMsgRef, {
              content: `⚠️ إشعار رسمي: انتقلت مسؤولية الرحلة والركاب للكابتن الجديد.`,
              type: 'system',
              senderId: 'system',
              timestamp: serverTimestamp()
          });
          bookingsSnap.docs.forEach((bookingDoc) => {
              batch.update(bookingDoc.ref, { 
                  carrierId: user.uid,
                  updatedAt: serverTimestamp()
              });
          });
          await batch.commit();
          toast({ title: "تم النقل بنجاح", description: "تم استلام الرحلة والركاب والحقوق المالية." });
      } catch (error) {
          console.error(error);
          toast({ variant: "destructive", title: "فشل نقل الرحلة", description: "لم يتم إجراء أي تغيير (تراجع آمن)." });
      }
  };
  
  return { bookings, directTrips, transfers, loading, handleAcceptTransfer, handleBookingUpdate };
}
