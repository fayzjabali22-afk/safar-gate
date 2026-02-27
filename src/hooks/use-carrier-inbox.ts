'use client';

import { useMemo } from 'react';
import { useUser, useFirestore, useCollection, useFunctions, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, doc, serverTimestamp, getDocs, limit, writeBatch } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { useToast } from '@/hooks/use-toast';
import type { Booking, Trip, TransferRequest } from '@/lib/data';
import { formatDate, formatBookingId } from '@/lib/formatters';
import { getCityName } from '@/lib/constants';

/**
 * @file src/hooks/use-carrier-inbox.ts
 * @description CARRIER INBOX ENGINE [STERILIZED SC-460]
 * Protocol 88: Enforced read limits and memoized references.
 * Protocol 16: Zero spaghetti logic. Pure data mapping.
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

  const bQuery = useMemoFirebase(() => {
    if (!user?.uid || !firestore) return null;
    return query(
      collection(firestore, 'bookings'), 
      where('carrierId', '==', user.uid), 
      where('status', '==', 'Pending-Carrier-Confirmation'), 
      orderBy('createdAt', 'desc'),
      limit(10)
    );
  }, [user?.uid, firestore]);

  const dQuery = useMemoFirebase(() => {
    if (!user?.uid || !firestore) return null;
    return query(
      collection(firestore, 'trips'), 
      where('targetCarrierId', '==', user.uid), 
      where('requestType', '==', 'Direct'), 
      where('status', '==', 'Awaiting-Offers'), 
      orderBy('createdAt', 'desc'),
      limit(10)
    );
  }, [user?.uid, firestore]);

  const tQuery = useMemoFirebase(() => {
    if (!user?.uid || !firestore) return null;
    return query(
      collection(firestore, 'transferRequests'), 
      where('toCarrierId', '==', user.uid), 
      where('status', '==', 'pending'), 
      orderBy('createdAt', 'desc'),
      limit(10)
    );
  }, [user?.uid, firestore]);

  const { data: rawBookings, isLoading: loadBookings } = useCollection<Booking>(bQuery);
  const { data: rawDirectTrips, isLoading: loadDirect } = useCollection<Trip>(dQuery);
  const { data: rawTransfers, isLoading: loadTransfers } = useCollection<TransferRequest>(tQuery);

  const bookings = useMemo(() => rawBookings?.map(b => ({
    raw: b,
    id: b.id,
    displayTitle: `حجز: ${b.passengersDetails?.[0]?.name || 'مسافر'}`,
    displaySubtitle: formatBookingId(b.id),
    displayDate: b.createdAt ? formatDate(b.createdAt.toDate(), 'p - d MMMM') : 'الآن',
    displayPrice: `${b.totalPrice.toFixed(2)} ${b.currency || 'JOD'}`,
    paxLabel: `${b.seats} مقعد`,
  })) || [], [rawBookings]);

  const directTrips = useMemo(() => rawDirectTrips?.map(t => ({
    raw: t,
    id: t.id,
    displayTitle: `${getCityName(t.origin)} ⬅ ${getCityName(t.destination)}`,
    displaySubtitle: 'طلب مباشر',
    displayDate: formatDate(t.departureDate, 'EEEE, d MMMM'),
    displayPrice: t.targetPrice ? `${t.targetPrice} ${t.currency || 'JOD'}` : 'بانتظار عرضك',
    paxLabel: `${t.passengers || 1} ركاب`,
  })) || [], [rawDirectTrips]);

  const transfers = useMemo(() => rawTransfers?.map(tr => ({
    raw: tr,
    id: tr.id,
    displayTitle: `نقل رحلة من زميل`,
    displaySubtitle: `${getCityName(tr.tripDetails.origin)} ➝ ${getCityName(tr.tripDetails.destination)}`,
    displayDate: formatDate(tr.tripDetails.departureDate, 'd MMMM yyyy'),
    displayPrice: 'أمانة ركاب',
    paxLabel: `${tr.tripDetails.passengerCount} ركاب`,
  })) || [], [rawTransfers]);

  const handleBookingUpdate = async (bookingId: string, action: 'accept' | 'reject'): Promise<boolean> => {
      if (!firestore || !functions) return false;
      if (action === 'reject') {
          try {
              const batch = writeBatch(firestore);
              batch.update(doc(firestore, 'bookings', bookingId), { status: 'Cancelled', cancelledBy: 'carrier', updatedAt: serverTimestamp() });
              await batch.commit();
              toast({ title: 'تم رفض الحجز ❌' });
              return true;
          } catch { return false; }
      }
      if (action === 'accept') {
          try {
            const acceptFn = httpsCallable(functions, 'acceptBookingSafe');
            await acceptFn({ bookingId });
            toast({ title: 'تم قبول الرحلة بنجاح ✅' });
            return true;
          } catch {
            toast({ variant: 'destructive', title: 'فشل القبول السحابي' });
            return false;
          }
      }
      return false;
  };

  return { bookings, directTrips, transfers, loading: loadBookings || loadDirect || loadTransfers, handleBookingUpdate };
}
