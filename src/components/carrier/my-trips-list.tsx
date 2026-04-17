'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Edit, Trash2, Loader2, CheckCircle2, AlertTriangle, User, Route, UserPlus, Ban, UserCircle, Store, Star, Zap, Clock, ShieldCheck } from 'lucide-react';
import type { Trip, Booking, UserProfile } from '@/lib/data';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from '@/components/ui/alert-dialog';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import { TripManifestDialog } from './trip-manifest-dialog';
import { useTripActions } from '@/hooks/use-trip-actions';
import { useFirestore, useUser, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { collection, query, where, addDoc, updateDoc, doc, serverTimestamp, increment, orderBy, limit } from 'firebase/firestore';
import { getCityName } from '@/lib/constants';
import { formatDate } from '@/lib/formatters';
import { useLocale, useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useOfferDialog } from '@/hooks/use-offer-dialog';
import { OfferDialog } from './offer-dialog';

interface MyTripsListProps {
  trips: Trip[];
  isLoading: boolean;
  onEdit: (trip: Trip) => void;
  carrierProfile: UserProfile | null;
}

// ── Direct Booking Dialog ──────────────────────────────────────────
function DirectBookingDialog({ trip, isOpen, onClose }: { trip: Trip; isOpen: boolean; onClose: () => void }) {
  const locale = useLocale();
  const t = useTranslations('carrier');
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', nationality: '', documentNumber: '', type: 'adult' as 'adult' | 'minor' | 'infant', seats: 1 });

  const handleSubmit = async () => {
    if (!firestore || !user) return;
    const depDate = (trip.departureDate as any)?.toDate?.()
      ? (trip.departureDate as any).toDate()
      : new Date(trip.departureDate);
    if (depDate < new Date()) {
      toast({ variant: 'destructive', title: t('timeExpired'), description: t('timeExpiredDesc') });
      return;
    }

    if (!form.name.trim() || !form.nationality.trim() || !form.documentNumber.trim()) {
      toast({ variant: 'destructive', title: t('fillAllFields') });
      return;
    }
    if (form.seats > (trip.availableSeats || 0)) {
      toast({ variant: 'destructive', title: t('seatsExceeded') });
      return;
    }
    setLoading(true);
    try {
      const bookingRef = await addDoc(collection(firestore, 'bookings'), {
        tripId: trip.id, carrierId: user.uid, userId: user.uid, bookedByCarrier: true,
        seats: form.seats, passengersDetails: [{ name: form.name.trim(), nationality: form.nationality.trim(), documentNumber: form.documentNumber.trim(), type: form.type }],
        status: 'Confirmed', totalPrice: (trip.price || 0) * form.seats, currency: trip.currency,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(firestore, 'trips', trip.id), {
        availableSeats: increment(-form.seats),
        bookingIds: [...(trip.bookingIds || []), bookingRef.id],
        updatedAt: serverTimestamp(),
      });
      toast({ title: t('bookingSuccess') });
      onClose();
      setForm({ name: '', nationality: '', documentNumber: '', type: 'adult', seats: 1 });
    } catch (e: any) {
      toast({ variant: 'destructive', title: t('bookingFailed'), description: e?.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !loading && !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><UserPlus className="h-5 w-5 text-primary" />{t('directBookingTitle')}</DialogTitle>
          <DialogDescription>
            {getCityName(trip.origin, locale)} {locale === 'ar' ? '←' : '→'} {getCityName(trip.destination, locale)} | {t('available')}: {trip.availableSeats} {t('seat')}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <Label>{t('fullName')}<span className="text-destructive">*</span></Label>
            <Input placeholder={t('passengerName')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} disabled={loading} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t('nationality')}<span className="text-destructive">*</span></Label>
              <Input placeholder={t('nationalityPlaceholder')} value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} disabled={loading} />
            </div>
            <div className="space-y-2">
              <Label>{t('docNumber')}<span className="text-destructive">*</span></Label>
              <Input placeholder={t('docPlaceholder')} value={form.documentNumber} onChange={(e) => setForm({ ...form, documentNumber: e.target.value })} disabled={loading} className="font-mono" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label> {t('passengerType')}</Label>
              <Select value={form.type} onValueChange={(v: any) => setForm({ ...form, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="adult">{t('adult')}</SelectItem>
                  <SelectItem value="minor">{t('minor')}</SelectItem>
                  <SelectItem value="infant">{t('infant')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t('seatsCount')}</Label>
              <Select value={String(form.seats)} onValueChange={(v) => setForm({ ...form, seats: Number(v) })}>
                <SelectTrigger className="h-12 bg-muted/20 border-primary/10 font-mono font-black"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-xl">
                  {Array.from({ length: trip.availableSeats || 1 }, (_, i) => i + 1).map(n => (
                    <SelectItem key={n} value={String(n)} className="font-black font-mono">{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="bg-muted/40 rounded-lg p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('total')}</span>
              <span className="font-bold">{((trip.price || 0) * form.seats).toFixed(2)} {trip.currency}</span>
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>{t('cancel')}</Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? <><Loader2 className="h-4 w-4 animate-spin ml-2" />{t('bookingInProgress')}</> : <><UserPlus className="h-4 w-4 ml-2" /> {t('confirmBooking')}</>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Passengers List ────────────────────────────────────────────────
function TripPassengers({ trip }: { trip: Trip }) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [cancellingBookingId, setCancellingBookingId] = useState<string | null>(null);
  const [loadingCancel, setLoadingCancel] = useState(false);
  const t = useTranslations('carrier')
  const bookingsQuery1 = useMemoFirebase(() => {
    if (!firestore || !trip.id) return null;
    return query(
      collection(firestore, 'bookings'),
      where('tripId', '==', trip.id),
      where('status', 'in', ['Confirmed', 'Pending-Carrier-Confirmation', 'Pending-Payment'])
    );
  }, [firestore, trip.id]);

  const bookingsQuery2 = useMemoFirebase(() => {
    if (!firestore || !trip.id) return null;
    return query(
      collection(firestore, 'bookings'),
      where('carrierTripId', '==', trip.id),
      where('status', 'in', ['Confirmed', 'Pending-Carrier-Confirmation', 'Pending-Payment'])
    );
  }, [firestore, trip.id]);

  const { data: bookings1 } = useCollection<Booking>(bookingsQuery1);
  const { data: bookings2 } = useCollection<Booking>(bookingsQuery2);

  const bookings = useMemo(() => {
    const all = [...(bookings1 || []), ...(bookings2 || [])];
    const seen = new Set<string>();
    return all.filter(b => {
      if (seen.has(b.id)) return false;
      seen.add(b.id);
      return true;
    });
  }, [bookings1, bookings2]);

  const allPassengers = bookings.flatMap((b) =>
    (b.passengersDetails || []).map((p, idx) => ({
      ...p,
      bookingId: b.id,
      bookingStatus: b.status,
      seats: b.seats,
      passengerIndex: idx,
      bookedByCarrier: b.bookedByCarrier || false
    }))
  );

  const handleCancelBooking = async () => {
    if (!firestore || !cancellingBookingId) return;
    setLoadingCancel(true);
    try {
      const booking = bookings.find(b => b.id === cancellingBookingId);
      if (!booking) return;
      await updateDoc(doc(firestore, 'bookings', cancellingBookingId), {
        status: 'Cancelled', cancelledBy: 'carrier',
        cancelledAt: serverTimestamp(), updatedAt: serverTimestamp()
      });
      await updateDoc(doc(firestore, 'trips', trip.id), {
        availableSeats: increment(booking.seats), updatedAt: serverTimestamp()
      });
      if (booking.userId) {
        await addDoc(collection(firestore, 'notifications'), {
          userId: booking.userId, title: t('cancelledNotif'),
          message: t('cancelledByCarrier'), type: 'trip_update',
          isRead: false, createdAt: serverTimestamp()
        });
      }
      toast({ title: t('cancelSuccess') });
      setCancellingBookingId(null);
      setSelectedIndex(null);
    } catch {
      toast({ variant: 'destructive', title: t('cancelFailed') });
    } finally {
      setLoadingCancel(false);
    }
  };

  if (allPassengers.length === 0) return (
    <p className="text-xs text-muted-foreground text-center py-2">{t('noSeatsYet')}</p>
  );

  return (
    <>
      <div className="space-y-2">
        {allPassengers.map((p, i) => (
          <div key={i}>
            <button onClick={() => setSelectedIndex(selectedIndex === i ? null : i)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-black/20 border border-white/5 hover:border-primary/20 transition-all shadow-inner text-sm group">
              <span className="flex items-center gap-3">
                <span className="font-mono text-[9px] text-muted-foreground group-hover:text-primary transition-colors">#{i + 1}</span>
                <span className="font-black text-foreground/90">{p.name}</span>
              </span>
              <Badge variant={p.bookingStatus === 'Confirmed' ? 'default' : 'secondary'} className="text-[10px]">
                {p.bookingStatus === 'Confirmed' ? t('confirmed') :
                  p.bookingStatus === 'Pending-Carrier-Confirmation' ? t('pendingConfirm') : t('pendingPayment')}
              </Badge>
            </button>
            {selectedIndex === i && (
              <div className="bg-muted/20 border border-t-0 rounded-b-lg px-3 py-2 space-y-2 text-sm animate-in fade-in duration-150">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('seatsNum')}</span>
                  <span className="font-semibold">{p.seats}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('nationality')}</span>
                  <span className="font-semibold">{p.nationality}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('docNumber')}</span>
                  <span className="font-mono font-semibold">{p.documentNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{t('docType')}</span>
                  <span className="font-semibold">
                    {p.type === 'adult' ? t('adult') : p.type === 'minor' ? t('minor') : t('infant')}
                  </span>
                </div>
                {p.bookedByCarrier && (
                  <Button variant="destructive" size="sm" className="w-full h-10 rounded-xl gap-2 font-black text-[10px] mt-2 shadow-lg"
                    onClick={() => setCancellingBookingId(p.bookingId)}>
                    <Ban className="h-3.5 w-3.5" /> {t('cancelBooking')}
                  </Button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <AlertDialog open={!!cancellingBookingId} onOpenChange={(o) => !o && setCancellingBookingId(null)}>
        <AlertDialogContent className="bg-card border-2 border-destructive/20 rounded-[2.5rem]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" /> {t('confirmCancelTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('confirmCancelDesc')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loadingCancel}>{t('goBack')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancelBooking} disabled={loadingCancel}
              className="bg-destructive">
              {loadingCancel ? <Loader2 className="h-4 w-4 animate-spin" /> : t('confirmCancelTitle')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ── صف طلب واحد ──
function OpportunityRow({ opportunity, carrierId, isOpen, onToggle, onOffer }: {
  opportunity: Trip; carrierId: string; isOpen: boolean; onToggle: () => void; onOffer: (passengerIntentId: string) => void;
}) {
  const firestore = useFirestore();
  const travelerRef = useMemoFirebase(() =>
    firestore ? doc(firestore, 'users', opportunity.userId) : null,
    [firestore, opportunity.userId]
  );
  const t = useTranslations('carrier')
  const { data: traveler } = useDoc<UserProfile>(travelerRef);
  const isDirectRequest = opportunity.requestType === 'Direct' && opportunity.targetCarrierId === carrierId;

  return (
    <div>
      <button onClick={onToggle}
        className={cn(
          "w-full flex items-center justify-between px-3 py-2 rounded-lg border transition-colors text-sm",
          isDirectRequest
            ? "bg-primary/10 border-primary/30 hover:bg-primary/20"
            : "bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/20"
        )}>
        <span className="flex items-center gap-2">
          <UserCircle className={cn("h-4 w-4", isDirectRequest ? "text-primary" : "text-amber-500")} />
          <span className="font-semibold">{traveler?.firstName || t('traveler')}</span>
          <span className="text-xs text-muted-foreground">• {opportunity.passengers} {t('seat')}</span>
        </span>
        <div className="flex items-center gap-2">
          {isDirectRequest && (
            <Badge className="bg-primary text-[10px] gap-1"><Star className="h-3 w-3" /> {t('customRequest')}</Badge>
          )}
        </div>
      </button>
      {isOpen && (
        <div className="bg-muted/20 border border-t-0 rounded-b-lg px-3 py-3 space-y-2 text-sm animate-in fade-in duration-150">
          <div className="flex justify-between"><span className="text-muted-foreground">{t('travelerName')}</span><span className="font-semibold">{traveler?.firstName} {traveler?.lastName}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">{t('seatsNum')}</span><span className="font-semibold">{opportunity.passengers} {t('seatsNum')}</span></div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t('requestType')}</span>
            <span className={cn("font-semibold", isDirectRequest ? "text-primary" : "text-muted-foreground")}>
              {isDirectRequest ? t('directForYou') : t('generalMarket')}
            </span>
          </div>
          {opportunity.notes && <div className="bg-muted/30 rounded p-2 text-xs text-muted-foreground">{opportunity.notes}</div>}
          <Button size="sm" className="w-full mt-2"
            onClick={() => onOffer(opportunity.id)}>
            {t('sendOffer')}
          </Button>
        </div>
      )}
    </div>
  );
}

// ── ✅ طلبات Direct — عميل طلب الناقل بالاسم ──
function DirectOpportunities({ trip, carrierId }: { trip: Trip; carrierId: string }) {
  const firestore = useFirestore();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [currentPassengerIntentId, setCurrentPassengerIntentId] = useState('');
  const t = useTranslations('carrier')
  // [PROTOCOL 16]: Clean Hook Consumption - AI Residue Purged
  const { openOfferDialog, selectedTrip, isDialogOpen, setIsDialogOpen, handleSendOffer } = useOfferDialog();

  const q = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
      collection(firestore, 'trips'),
      where('status', '==', 'Awaiting-Offers'),
      where('origin', '==', trip.origin),
      where('destination', '==', trip.destination),
      limit(10)
    );
  }, [firestore, trip.origin, trip.destination, carrierId]);

  const { data: opps } = useCollection<Trip>(q);

  const filteredOpps = useMemo(() => {
    if (!opps) return [];
    return opps.filter(opp =>
      opp.requestType === 'Direct' && opp.targetCarrierId === carrierId
    );
  }, [opps, carrierId]);

  if (!filteredOpps || filteredOpps.length === 0) return (
    <p className="text-xs text-muted-foreground text-center py-2">{t('noDirectOrders')}</p>
  );

  return (
    <>
      <div className="space-y-2">
        {filteredOpps.map((opp, i) => (
          <OpportunityRow key={opp.id} opportunity={opp} carrierId={carrierId}
            isOpen={selectedIndex === i} onToggle={() => setSelectedIndex(selectedIndex === i ? null : i)}
            onOffer={(passengerIntentId) => {
              openOfferDialog(trip);
              setCurrentPassengerIntentId(passengerIntentId);
            }}
          />
        ))}
      </div>
      {selectedTrip && (
        <OfferDialog isOpen={isDialogOpen} onOpenChange={setIsDialogOpen} trip={selectedTrip}
          onSendOffer={(offerData) => handleSendOffer(offerData, currentPassengerIntentId)}
        />
      )}
    </>
  );
}

// ── ✅ طلبات General — طلبات عامة على نفس المسار ──
function GeneralOpportunities({ trip, carrierId }: { trip: Trip; carrierId: string }) {
  const firestore = useFirestore();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [currentPassengerIntentId, setCurrentPassengerIntentId] = useState('');
  const t = useTranslations('carrier')
  // [PROTOCOL 16]: Clean Hook Consumption - AI Residue Purged
  const { openOfferDialog, selectedTrip, isDialogOpen, setIsDialogOpen, handleSendOffer } = useOfferDialog();

  const q = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
      collection(firestore, 'trips'),
      where('status', '==', 'Awaiting-Offers'),
      where('origin', '==', trip.origin),
      where('destination', '==', trip.destination),
      limit(10)
    );
  }, [firestore, trip.origin, trip.destination]);

  const { data: opps } = useCollection<Trip>(q);

  const filteredOpps = useMemo(() => {
    if (!opps) return [];
    return opps.filter(opp => opp.requestType === 'General');
  }, [opps]);

  if (!filteredOpps || filteredOpps.length === 0) return <p className="text-xs text-muted-foreground text-center py-2">{t('noGeneralOrders')}</p>;

  return (
    <>
      <div className="space-y-2">
        {filteredOpps.map((opp, i) => (
          <OpportunityRow key={opp.id} opportunity={opp} carrierId={carrierId}
            isOpen={selectedIndex === i} onToggle={() => setSelectedIndex(selectedIndex === i ? null : i)}
            onOffer={(passengerIntentId) => {
              openOfferDialog(trip);
              setCurrentPassengerIntentId(passengerIntentId);
            }}
          />
        ))}
      </div>
      {selectedTrip && (
        <OfferDialog isOpen={isDialogOpen} onOpenChange={setIsDialogOpen} trip={selectedTrip}
          onSendOffer={(offerData) => handleSendOffer(offerData, currentPassengerIntentId)}
        />
      )}
    </>
  );
}

// ── Single Trip Card ───────────────────────────────────────────────
function TripCard({ trip, onEdit, carrierProfile }: { trip: Trip; onEdit: (trip: Trip) => void; carrierProfile: UserProfile | null }) {
  const locale = useLocale();
  const { user } = useUser();
  const [manifestOpen, setManifestOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [showBlockingAlert, setShowBlockingAlert] = useState(false);
  const [directBookingOpen, setDirectBookingOpen] = useState(false);
  const { isProcessing, completeTrip, cancelTrip } = useTripActions();
  const t = useTranslations('carrier')
  const isCompleted = useMemo(() => {
    if (['Completed', 'Cancelled'].includes(trip.status)) return true;
    const depDate = (trip.departureDate as any)?.toDate?.()
      ? (trip.departureDate as any).toDate()
      : new Date(trip.departureDate || 0);
    const durationHours = (trip as any).estimatedDurationHours || 0;
    const endDate = new Date(depDate.getTime() + durationHours * 60 * 60 * 1000);
    return endDate < new Date();
  }, [trip.status, trip.departureDate, (trip as any).estimatedDurationHours]);

  const isDeparted = useMemo(() => {
    const depDate = (trip.departureDate as any)?.toDate?.()
      ? (trip.departureDate as any).toDate()
      : new Date(trip.departureDate);
    return depDate < new Date();
  }, [trip.departureDate]);

  const isThisProcessing = isProcessing?.endsWith(trip.id);
  const capacity = carrierProfile?.vehicleCapacity || (trip as any).vehicleCapacity || 0;
  const available = trip.availableSeats ?? 0;
  const booked = Math.max(0, capacity - available);
  const fillPct = capacity > 0 ? Math.min(100, (booked / capacity) * 100) : 0;
  const isFull = available <= 0;
  const hasBookings = trip.bookingIds && trip.bookingIds.length > 0;
  const carrierId = user?.uid || '';


  {/* <Card className={cn(
        "overflow-hidden border-2 shadow-md transition-all duration-300",
        isCompleted
          ? "border-gray-500/40"
          : "border-blue-400 hover:border-yellow-300 hover:shadow-[0_0_12px_2px_rgba(234,179,8,0.35)]"
      )}></Card> */}
  return (
    <>
      <Card className={cn(
        "relative overflow-hidden border-2 shadow-md transition-all duration-300",
        isCompleted
          ? "border-gray-500/40 opacity-60 pointer-events-none"
          : "border-blue-400 hover:border-yellow-300 hover:shadow-[0_0_12px_2px_rgba(234,179,8,0.35)]"
      )}>
        {isCompleted && (
          <div className="absolute inset-0 bg-black/40 z-50 flex items-center justify-center">
            <span className="text-white font-bold text-lg">
              {t('endTrip')}
            </span>
          </div>
        )}
        <div className="p-4 text-white bg-[#200a0f89] border-b border-b-amber-200/30">
          <div className="flex justify-between items-start ">
            <h2 className="text-lg font-bold">
              {getCityName(trip.origin, locale)}<span className="mx-2 font-light opacity-70">←</span>{getCityName(trip.destination, locale)}
            </h2>
            <Badge variant="outline" className="text-white border-white/40 text-[10px]">
              {trip.status === 'Planned' ? t('scheduled') : trip.status === 'In-Transit' ? t('inTheWay') : trip.status}
            </Badge>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-3 text-center">
            <div className="bg-white/10 rounded-lg p-2">
              <p className="text-[10px] opacity-70">{t('flightNumber')}</p>
              <p className="font-mono font-bold text-sm">{trip.id.slice(-6).toUpperCase()}</p>
            </div>
            <div className="bg-white/10 rounded-lg p-2">
              <p className="text-[10px] opacity-70">{t('departureTime')}</p>
              <p className="font-bold text-sm">{formatDate(trip.departureDate, 'hh:mm a', locale)}</p>
            </div>
            <div className="bg-white/10 rounded-lg p-2">
              <p className="text-[10px] opacity-70">{t('date')}</p>
              <p className="font-bold text-sm">{formatDate(trip.departureDate, 'dd/MM/yyyy', locale)}</p>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-4 bg-[#200a0f89]">
          <div className="h-3 w-full bg-secondary/50 rounded-full overflow-hidden border border-border/50">
            <div className={cn("h-full transition-all duration-500", isFull ? "bg-red-500" : fillPct > 80 ? "bg-orange-500" : "bg-emerald-500")}
              style={{ width: `${fillPct}%` }} />
          </div>

          <div className="flex items-center justify-between">
            {/* <h3 className="text-sm font-bold">{isFull ? '🚫 '+{t('flightFull')} : `🪑{t('emptySeats')} : ${available}`}</h3> */}
            <h3 className="text-sm font-bold">
              {isFull ? `🚫 ${t('flightFull')}` : `🪑 ${t('emptySeats')} : ${available}`}
            </h3>
            {!isFull && (
              <Button
                size="sm"
                variant="outline"
                className="h-9 rounded-xl border-primary/20 bg-primary/5 text-primary hover:bg-primary hover:text-black font-black text-[10px] gap-2 transition-all shadow-lg"
                onClick={() => setDirectBookingOpen(true)}
                // disabled={isDeparted}
                disabled={isCompleted || !!isThisProcessing}
                title={isDeparted ? t('takeOffTime') : ''}
              >
                <UserPlus className="h-3.5 w-3.5" /> {t('bookedYourClients')}
              </Button>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex gap-1 items-center">
              <UserCircle className="size-4 text-primary" />
              <h3 className="text-sm font-bold">{t('clientRequests')}</h3>
            </div>
            <DirectOpportunities trip={trip} carrierId={carrierId} />
          </div>

          <div className="space-y-2">
            <div className="flex gap-1 items-center">
              <Store className="size-4 text-amber-500" />
              <h3 className="text-sm font-bold">{t('requestsMarket')}</h3>
            </div>
            <GeneralOpportunities trip={trip} carrierId={carrierId} />
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />{t('reservedSeats')} ({booked})
            </h3>
            <TripPassengers trip={trip} />
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm pt-1 border-t">
            <div><p className="text-xs text-muted-foreground">{t('price')}</p><p className="font-semibold">{trip.price} {trip.currency}</p></div>
            <div><p className="text-xs text-muted-foreground">{t('meetingPoint')}</p><p className="font-semibold text-xs truncate">{trip.meetingPoint || '—'}</p></div>
          </div>

          {trip.status === 'In-Transit' ? (
            <Button className="w-full h-16 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xl rounded-3xl shadow-[0_15px_40px_rgba(16,185,129,0.3)] transition-all active:scale-95 gap-3" onClick={() => completeTrip(trip)} disabled={!!isThisProcessing}>
              {isThisProcessing ? <Loader2 className="h-6 w-6 animate-spin" /> : <CheckCircle2 className="h-6 w-6" />}
              أكدتُ الوصول والمغادرة ✅
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1 gap-1" onClick={() => setManifestOpen(true)} disabled={!!isThisProcessing}>
                <User className="h-4 w-4" /> {t('Statement')}
              </Button>
              <Button variant="ghost" size="icon"
                className={cn("h-9 w-9", hasBookings ? "text-muted-foreground opacity-40 cursor-not-allowed" : "text-blue-600")}
                onClick={() => !hasBookings && onEdit(trip)}
                //  disabled={!!isThisProcessing || !!hasBookings}
                disabled={isCompleted || !!isThisProcessing || !!hasBookings}

              >
                <Edit className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-9 w-9"
                onClick={() => hasBookings ? setShowBlockingAlert(true) : setCancelOpen(true)}
                // disabled={!!isThisProcessing || !!hasBookings}
                disabled={isCompleted || !!isThisProcessing || !!hasBookings}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
              <div className="flex gap-2 shrink-0">
                <Button variant="ghost" size="icon"
                    className={cn("h-14 w-14 rounded-2xl border border-white/5 transition-all shadow-xl", hasBookings ? "opacity-20 cursor-not-allowed" : "text-blue-400 bg-blue-500/5 hover:bg-blue-500/20")}
                    onClick={() => !hasBookings && onEdit(trip)} disabled={!!isThisProcessing || !!hasBookings}>
                    <Edit className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" 
                    className={cn("h-14 w-14 rounded-2xl border border-white/5 transition-all shadow-xl", hasBookings ? "opacity-20 cursor-not-allowed" : "text-destructive bg-destructive/5 hover:bg-destructive/20")}
                    onClick={() => hasBookings ? setShowBlockingAlert(true) : setCancelOpen(true)} disabled={!!isThisProcessing || !!hasBookings}>
                    <Trash2 className="h-5 w-5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>

      <DirectBookingDialog trip={trip} isOpen={directBookingOpen} onClose={() => setDirectBookingOpen(false)} />
      <TripManifestDialog tripId={manifestOpen ? trip.id : null} trip={manifestOpen ? trip : null} open={manifestOpen} onOpenChange={setManifestOpen} />

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent className="bg-card border-2 border-destructive/20 rounded-[2.5rem]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive flex items-center gap-2 font-black italic uppercase">تأكيد إعدام الرحلة</AlertDialogTitle>
            <AlertDialogDescription className="text-xs font-bold leading-relaxed">
              أيها القائد، هل أنت متأكد من إلغاء هذه الرحلة من السجل الميداني؟ لا يمكن التراجع عن بتر البيانات بعد تأكيدك.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="rounded-2xl font-bold">تراجع</AlertDialogCancel>
            <AlertDialogAction onClick={() => { cancelTrip(trip); setCancelOpen(false); }} className="bg-destructive text-white rounded-2xl font-black shadow-xl flex-1">إعدام الرحلة نهائياً</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showBlockingAlert} onOpenChange={setShowBlockingAlert}>
        <AlertDialogContent className="bg-card border-2 border-red-500/30 rounded-[2.5rem]">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-500 font-black italic uppercase tracking-tighter"><AlertTriangle className="h-6 w-6" /> قانون التمرير السيادي</AlertDialogTitle>
            <AlertDialogDescription className="space-y-3 pt-2 text-xs font-bold leading-relaxed">
              <p className="text-foreground text-sm">لا يمكن إعدام هذه الرحلة لوجود ركاب مؤكدين في المانيفست.</p>
              <p className="text-muted-foreground">دستور "سفريات" يحظر ترك المسافرين دون بديل. إذا تعطلت مركبتك، يرجى استخدام مفاعل "نقل الرحلة" لزميل آخر لضمان استمرارية العبور.</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel className="w-full rounded-2xl font-black uppercase text-[10px] tracking-widest bg-primary text-black hover:bg-primary/90">علمُ ويُنفذ 🫡</AlertDialogCancel></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ── Main Export ────────────────────────────────────────────────────
export function MyTripsList({ trips, isLoading, onEdit, carrierProfile }: MyTripsListProps) {
  if (isLoading) return <div className="text-center py-10 text-muted-foreground">جاري التحميل...</div>;
  const t = useTranslations('myTripsList')
  if (!trips?.length) return (
    <div className="text-center py-16 text-muted-foreground border-2 border-dashed rounded-lg bg-card col-span-full">
      <Route className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
      <p className="font-bold">{t('emptyTitle')}</p>
      <p className="text-sm mt-1">{t('createTrip')}</p>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
      {trips.map(trip => (
        <TripCard key={trip.id} trip={trip} onEdit={onEdit} carrierProfile={carrierProfile} />
      ))}
    </div>
  );
}