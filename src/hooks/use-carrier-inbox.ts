'use client';

import { useMemo } from 'react';
import { useUser, useFirestore, useCollection, useFunctions, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, doc, serverTimestamp, arrayUnion, writeBatch, getDocs } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { useToast } from '@/hooks/use-toast';
import type { Booking, Trip, TransferRequest } from '@/lib/data';
import { formatDate, formatBookingId } from '@/lib/formatters';
import { getCityName } from '@/lib/constants';

/**
 * @file src/hooks/use-carrier-inbox.ts
 * @description CARRIER INBOX ENGINE [STERILIZED SC-415 / STABILIZED SC-453]
 * Protocol 88: Stable query generation to prevent network chattiness.
 */

export interface SterileInboxItem<T> {
    raw: T;
    id: string;
    displayTitle: string;
    displaySubtitle: string;
    displayDate: string;
    displayPrice: string;
    paxLabel: string;
}

export function useCarrierInbox() {
  const { user } = useUser();
  const firestore = useFirestore();
  const functions = useFunctions();
  const { toast } = useToast();

  // [SC-453] Stabilization Logic: Pure queries without re-render noise
  const bookingsQuery = useMemoFirebase(() => {
    if (!user?.uid || !firestore) return null;
    return query(collection(firestore, 'bookings'), where('carrierId', '==', user.uid), where('status', '==', 'Pending-Carrier-Confirmation'), orderBy('createdAt', 'desc'));
  }, [user?.uid, firestore]);

  const directQuery = useMemoFirebase(() => {
    if (!user?.uid || !firestore) return null;
    return query(collection(firestore, 'trips'), where('targetCarrierId', '==', user.uid), where('requestType', '==', 'Direct'), where('status', '==', 'Awaiting-Offers'), orderBy('createdAt', 'desc'));
  }, [user?.uid, firestore]);

  const transfersQuery = useMemoFirebase(() => {
    if (!user?.uid || !firestore) return null;
    return query(collection(firestore, 'transferRequests'), where('toCarrierId', '==', user.uid), where('status', '==', 'pending'), orderBy('createdAt', 'desc'));
  }, [user?.uid, firestore]);

  const { data: rawBookings, isLoading: loadBookings } = useCollection<Booking>(bookingsQuery);
  const { data: rawDirectTrips, isLoading: loadDirect } = useCollection<Trip>(directQuery);
  const { data: rawTransfers, isLoading: loadTransfers } = useCollection<TransferRequest>(transfersQuery);

  const bookings = useMemo((): SterileInboxItem<Booking>[] => {
    if (!rawBookings) return [];
    return rawBookings.map(b => ({
        raw: b,
        id: b.id,
        displayTitle: `طلب حجز: ${b.passengersDetails?.[0]?.name || 'مسافر'}`,
        displaySubtitle: formatBookingId(b.id),
        displayDate: b.createdAt ? formatDate(b.createdAt.toDate(), 'p - d MMMM') : 'الآن',
        displayPrice: `${b.totalPrice.toFixed(2)} ${b.currency || 'JOD'}`,
        paxLabel: `${b.seats} مقعد`,
    }));
  }, [rawBookings]);

  const directTrips = useMemo((): SterileInboxItem<Trip>[] => {
    if (!rawDirectTrips) return [];
    return rawDirectTrips.map(t => ({
        raw: t,
        id: t.id,
        displayTitle: `${getCityName(t.origin)} ⬅ ${getCityName(t.destination)}`,
        displaySubtitle: 'طلب خاص موجه لك',
        displayDate: formatDate(t.departureDate, 'EEEE, d MMMM'),
        displayPrice: t.targetPrice ? `${t.targetPrice} ${t.currency || 'JOD'}` : 'بانتظار عرضك',
        paxLabel: `${t.passengers || 1} ركاب`,
    }));
  }, [rawDirectTrips]);

  const transfers = useMemo((): SterileInboxItem<TransferRequest>[] => {
    if (!rawTransfers) return [];
    return rawTransfers.map(tr => ({
        raw: tr,
        id: tr.id,
        displayTitle: `نقل رحلة من زميل`,
        displaySubtitle: `${getCityName(tr.tripDetails.origin)} ➝ ${getCityName(tr.tripDetails.destination)}`,
        displayDate: formatDate(tr.tripDetails.departureDate, 'd MMMM yyyy'),
        displayPrice: 'أمانة ركاب',
        paxLabel: `${tr.tripDetails.passengerCount} ركاب`,
    }));
  }, [rawTransfers]);

  const loading = loadBookings || loadDirect || loadTransfers;

  const handleBookingUpdate = async (bookingId: string, action: 'accept' | 'reject'): Promise<boolean> => {
      if (!firestore || !functions) return false;
      
      if (action === 'reject') {
          try {
              const batch = writeBatch(firestore);
              batch.update(doc(firestore, 'bookings', bookingId), { 
                  status: 'Cancelled', 
                  cancelledBy: 'carrier', 
                  cancellationReason: 'Rejected', 
                  updatedAt: serverTimestamp() 
              });
              await batch.commit();
              toast({ title: 'تم رفض الحجز ❌' });
              return true;
          } catch { return false; }
      }
      
      if (action === 'accept') {
          const acceptFn = httpsCallable<{ bookingId: string }, { success: boolean }>(functions, 'acceptBookingSafe');
          try {
            await acceptFn({ bookingId });
            toast({ title: 'تم قبول الرحلة بنجاح ✅' });
            return true;
          } catch (error: any) {
            toast({ variant: 'destructive', title: 'خطأ', description: 'حدث خطأ أثناء الاتصال بالخادم.' });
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
