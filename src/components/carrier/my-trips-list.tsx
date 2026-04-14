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
import { useLocale } from 'next-intl';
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
      toast({ variant: 'destructive', title: 'انتهى وقت الإقلاع', description: 'لا يمكن إضافة ركاب بعد موعد الرحلة.' });
      return;
    }

    if (!form.name.trim() || !form.nationality.trim() || !form.documentNumber.trim()) {
      toast({ variant: 'destructive', title: 'يجب إدخال جميع البيانات' });
      return;
    }
    if (form.seats > (trip.availableSeats || 0)) {
      toast({ variant: 'destructive', title: 'عدد المقاعد أكبر من المتاح' });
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
      toast({ title: 'تم الحجز المباشر بنجاح ✅' });
      onClose();
      setForm({ name: '', nationality: '', documentNumber: '', type: 'adult', seats: 1 });
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'فشل الحجز', description: e?.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !loading && !o && onClose()}>
      <DialogContent className="sm:max-w-md bg-card border-2 border-primary/20 rounded-[2.5rem] shadow-2xl" dir="rtl">
        <DialogHeader className="text-right">
          <div className="p-3 bg-primary/10 w-fit rounded-xl mb-2"><UserPlus className="h-6 w-6 text-primary" /></div>
          <DialogTitle className="text-2xl font-black italic uppercase tracking-tighter">حجز مقعد مباشر</DialogTitle>
          <DialogDescription className="text-xs font-bold text-muted-foreground">
            {getCityName(trip.origin, 'ar')} ◄ {getCityName(trip.destination, 'ar')} | متاح: {trip.availableSeats} مقعد
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest px-1">الاسم الكامل (للكشف الرسمي)</Label>
            <Input placeholder="أدخل اسم الراكب الرباعي" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} disabled={loading} className="h-12 bg-muted/20 border-primary/10 font-bold" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest px-1">الجنسية</Label>
              <Input placeholder="أردني / سوري..." value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} disabled={loading} className="h-12 bg-muted/20 border-primary/10 font-bold" />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest px-1">رقم الوثيقة</Label>
              <Input placeholder="رقم الجواز / الهوية" value={form.documentNumber} onChange={(e) => setForm({ ...form, documentNumber: e.target.value })} disabled={loading} className="h-12 bg-muted/20 border-primary/10 font-mono font-bold ltr text-center" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest px-1">نوع الراكب</Label>
              <Select value={form.type} onValueChange={(v: any) => setForm({ ...form, type: v })}>
                <SelectTrigger className="h-12 bg-muted/20 border-primary/10 font-bold"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="adult" className="font-bold">بالغ</SelectItem>
                  <SelectItem value="minor" className="font-bold">قاصر</SelectItem>
                  <SelectItem value="infant" className="font-bold">رضيع</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest px-1">عدد المقاعد</Label>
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
          <div className="bg-primary/5 rounded-2xl p-4 border border-dashed border-primary/20 flex justify-between items-center shadow-inner">
              <span className="text-[10px] font-black text-muted-foreground uppercase">المبلغ الإجمالي</span>
              <span className="font-black text-xl text-primary">{((trip.price || 0) * form.seats).toFixed(2)} {trip.currency}</span>
          </div>
        </div>
        <DialogFooter className="gap-3 pt-4">
          <Button variant="ghost" onClick={onClose} disabled={loading} className="rounded-2xl font-bold h-14">إلغاء</Button>
          <Button onClick={handleSubmit} disabled={loading} className="flex-1 h-14 rounded-2xl font-black shadow-xl gap-2 active:scale-95 transition-all">
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <><UserPlus className="h-5 w-5" /> إنفاذ الحجز المباشر</>}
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
          userId: booking.userId, title: 'تم إلغاء حجزك 🚫',
          message: 'قام الناقل بإلغاء حجزك.', type: 'trip_update',
          isRead: false, createdAt: serverTimestamp()
        });
      }
      toast({ title: 'تم إلغاء الحجز ✅' });
      setCancellingBookingId(null);
      setSelectedIndex(null);
    } catch {
      toast({ variant: 'destructive', title: 'فشل الإلغاء' });
    } finally {
      setLoadingCancel(false);
    }
  };

  if (allPassengers.length === 0) return (
    <p className="text-[10px] font-bold text-muted-foreground text-center py-4 opacity-40 italic">لا يوجد مقاعد محجوزة بعد</p>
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
              <Badge variant={p.bookingStatus === 'Confirmed' ? 'default' : 'secondary'} className="text-[8px] font-black h-5 px-2 uppercase tracking-tighter">
                {p.bookingStatus === 'Confirmed' ? 'مؤكد' :
                  p.bookingStatus === 'Pending-Carrier-Confirmation' ? 'بانتظار التأكيد' : 'بانتظار الدفع'}
              </Badge>
            </button>
            {selectedIndex === i && (
              <div className="bg-primary/5 border border-t-0 border-white/5 rounded-b-2xl p-4 space-y-3 text-[11px] animate-in slide-in-from-top-2 duration-300 shadow-inner">
                <div className="flex justify-between font-bold text-muted-foreground"><span>عدد المقاعد</span><span className="text-foreground font-black">{p.seats}</span></div>
                <div className="flex justify-between font-bold text-muted-foreground"><span>الجنسية</span><span className="text-foreground font-black">{p.nationality}</span></div>
                <div className="flex justify-between font-bold text-muted-foreground"><span>رقم الوثيقة</span><span className="font-mono text-primary font-black">{p.documentNumber}</span></div>
                {p.bookedByCarrier && (
                  <Button variant="destructive" size="sm" className="w-full h-10 rounded-xl gap-2 font-black text-[10px] mt-2 shadow-lg"
                    onClick={() => setCancellingBookingId(p.bookingId)}>
                    <Ban className="h-3 w-3" /> إلغاء حجز الراكب 🚫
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
            <AlertDialogTitle className="text-destructive flex items-center gap-2 font-black italic uppercase">
              <AlertTriangle className="h-6 w-6" /> تأكيد إلغاء الحجز
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs font-bold leading-relaxed">
              أيها القائد، هل أنت متأكد من إلغاء هذا الحجز الموثق؟ سيتم تحرير المقعد في النخاع السحابي وإبلاغ المسافر بالإلغاء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel disabled={loadingCancel} className="rounded-2xl font-bold h-12">تراجع</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancelBooking} disabled={loadingCancel}
              className="bg-destructive text-white rounded-2xl font-black h-12 flex-1 shadow-xl">
              {loadingCancel ? <Loader2 className="h-4 w-4 animate-spin" /> : 'تأكيد البتر الجنائي'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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

  const statusColor =
    trip.status === 'Planned' ? 'from-blue-900/60 to-blue-950/80 border-blue-500/30' :
      trip.status === 'In-Transit' ? 'from-green-900/60 to-green-950/80 border-green-500/30' :
        'from-slate-900/60 to-slate-950/80 border-white/5';

  return (
    <>
      <Card className={cn(
        "overflow-hidden border-2 transition-all duration-500 rounded-[2.5rem] bg-card/40 backdrop-blur-xl shadow-2xl relative group",
        statusColor,
        isCompleted && "opacity-50 grayscale pointer-events-none"
      )}>
        <div className="p-6 relative">
          <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none group-hover:rotate-12 transition-transform duration-1000">
              <Route className="h-24 w-24" />
          </div>
          
          <div className="space-y-4 relative z-10">
            <div className="flex justify-between items-start">
              <h2 className="text-xl font-black tracking-tighter leading-none flex items-center gap-2 flex-wrap italic">
                {getCityName(trip.origin, locale)}
                <span className="text-primary/40 font-light text-lg">◄</span>
                {getCityName(trip.destination, locale)}
              </h2>
              <Badge variant="outline" className="bg-white/5 text-white border-white/10 text-[8px] font-black uppercase tracking-widest px-3 h-6">
                {trip.status === 'Planned' ? 'SCHEDULED' : trip.status === 'In-Transit' ? 'LIVE PULSE' : trip.status}
              </Badge>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-black/40 rounded-2xl p-3 border border-white/5 shadow-inner">
                <p className="text-[8px] font-black text-muted-foreground uppercase mb-1">الموعد</p>
                <p className="font-black text-[11px] text-white">{formatDate(trip.departureDate, 'hh:mm a', locale)}</p>
              </div>
              <div className="bg-black/40 rounded-2xl p-3 border border-white/5 shadow-inner">
                <p className="text-[8px] font-black text-muted-foreground uppercase mb-1">التاريخ</p>
                <p className="font-black text-[11px] text-white">{formatDate(trip.departureDate, 'dd/MM/yyyy', locale)}</p>
              </div>
              <div className="bg-black/40 rounded-2xl p-3 border border-white/5 shadow-inner">
                <p className="text-[8px] font-black text-muted-foreground uppercase mb-1">رقم الرحلة</p>
                <p className="font-black text-[11px] text-primary font-mono tracking-tighter">{trip.id.slice(-6).toUpperCase()}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6 bg-transparent">
          {/* Capacity Pulse */}
          <div className="space-y-2">
              <div className="flex justify-between items-end px-1">
                  <span className="text-[10px] font-black uppercase text-muted-foreground flex items-center gap-2">
                      <Zap className="h-3 w-3 text-primary" /> حالة الإشغال الميداني
                  </span>
                  <span className="text-[10px] font-black text-foreground">{booked} / {capacity}</span>
              </div>
              <div className="h-2.5 w-full bg-black/40 rounded-full overflow-hidden border border-white/5 p-0.5">
                <div className={cn("h-full transition-all duration-1000 rounded-full", isFull ? "bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]" : fillPct > 80 ? "bg-orange-500" : "bg-emerald-500")}
                  style={{ width: `${fillPct}%` }} />
              </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <h3 className="text-xs font-black italic uppercase tracking-tighter flex items-center gap-2">
                {isFull ? <Ban className="h-4 w-4 text-red-500" /> : <Clock className="h-4 w-4 text-primary animate-pulse" />}
                {isFull ? 'الرحلة ممتلئة بالكامل' : `المقاعد المتاحة: ${available}`}
            </h3>
            {!isFull && (
              <Button
                size="sm"
                variant="outline"
                className="h-9 rounded-xl border-primary/20 bg-primary/5 text-primary hover:bg-primary hover:text-black font-black text-[10px] gap-2 transition-all shadow-lg"
                onClick={() => setDirectBookingOpen(true)}
                disabled={isDeparted}
              >
                <UserPlus className="h-3.5 w-3.5" /> حجز ركابك يدوياً
              </Button>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-white/5 pb-2">
              <User className="h-4 w-4 text-primary" />
              <h3 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">مانيفست الركاب الحالي ({booked})</h3>
            </div>
            <TripPassengers trip={trip} />
          </div>

          <div className="grid grid-cols-2 gap-4 bg-black/20 p-4 rounded-2xl border border-white/5 shadow-inner">
            <div><p className="text-[8px] font-black text-muted-foreground uppercase mb-1">تسعيرة الركوب</p><p className="font-black text-lg text-primary tracking-tighter">{trip.price} {trip.currency}</p></div>
            <div className="text-left"><p className="text-[8px] font-black text-muted-foreground uppercase mb-1 text-right">نقطة الانطلاق</p><p className="font-bold text-[11px] text-foreground truncate text-right">{trip.meetingPoint || '---'}</p></div>
          </div>

          {trip.status === 'In-Transit' ? (
            <Button className="w-full h-16 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xl rounded-3xl shadow-[0_15px_40px_rgba(16,185,129,0.3)] transition-all active:scale-95 gap-3" onClick={() => completeTrip(trip)} disabled={!!isThisProcessing}>
              {isThisProcessing ? <Loader2 className="h-6 w-6 animate-spin" /> : <CheckCircle2 className="h-6 w-6" />}
              أكدتُ الوصول والمغادرة ✅
            </Button>
          ) : (
            <div className="flex gap-3 h-14">
              <Button variant="outline" className="flex-1 h-full rounded-2xl font-black text-xs uppercase tracking-widest bg-white/5 border-primary/20 hover:bg-primary/10 gap-2 transition-all shadow-lg" onClick={() => setManifestOpen(true)} disabled={!!isThisProcessing}>
                <FileText className="h-4 w-4 text-primary" /> كشف الحدود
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
  if (isLoading) return <div className="flex flex-col items-center justify-center py-20 opacity-30"><Loader2 className="h-12 w-12 animate-spin text-primary" /><p className="font-black text-xs mt-4 uppercase tracking-[0.3em]">Syncing Field Assets...</p></div>;

  if (!trips?.length) return (
    <div className="flex flex-col items-center justify-center py-32 px-8 border-2 border-dashed border-primary/10 rounded-[3rem] bg-card/20 text-center animate-in fade-in duration-1000 shadow-inner">
      <div className="bg-primary/5 p-6 rounded-full mb-6 border border-primary/10"><Route className="h-16 w-16 text-primary/20 animate-pulse" /></div>
      <h3 className="text-2xl font-black text-foreground/60 uppercase tracking-tighter">الساحة الميدانية فارغة</h3>
      <p className="text-sm text-muted-foreground font-bold mt-2 max-w-[240px]">أيها القائد، لا توجد رحلات مجدولة في سجلك. اضغط على الزر العائم (+) لتأسيس رحلتك السيادية الأولى.</p>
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
