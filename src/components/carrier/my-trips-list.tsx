
// 'use client';

// import { useEffect, useMemo, useState } from 'react';
// import { Button } from '@/components/ui/button';
// import { Input } from '@/components/ui/input';
// import { Label } from '@/components/ui/label';
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
// import { Edit, Trash2, Loader2, CheckCircle2, AlertTriangle, User, Route, UserPlus, Ban, User2, UserX, UserCircle, Store } from 'lucide-react';
// import type { Trip, Booking, UserProfile } from '@/lib/data';
// import {
//   AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
//   AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
// } from '@/components/ui/alert-dialog';
// import {
//   Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
// } from '@/components/ui/dialog';
// import { TripManifestDialog } from './trip-manifest-dialog';
// import { useTripActions } from '@/hooks/use-trip-actions';
// import { useFirestore, useUser, useCollection, useMemoFirebase, useDoc } from '@/firebase';
// import { collection, query, where, addDoc, updateDoc, doc, serverTimestamp, increment, orderBy, limit } from 'firebase/firestore';
// import { getCityName } from '@/lib/constants';
// import { formatDate } from '@/lib/formatters';
// import { useLocale, useTranslations } from 'next-intl';
// import { cn } from '@/lib/utils';
// import { Badge } from '@/components/ui/badge';
// import { Card } from '@/components/ui/card';
// import { useToast } from '@/hooks/use-toast';
// import { useOfferDialog } from '@/hooks/use-offer-dialog';
// import { useRouter } from 'next/navigation';
// import { useUserProfile } from '@/hooks/use-user-profile';
// import { useCarrierSubscription } from '@/hooks/use-carrier-subscription';

// interface MyTripsListProps {
//   trips: Trip[];
//   isLoading: boolean;
//   onEdit: (trip: Trip) => void;
//   carrierProfile: UserProfile | null;
// }

// // ── Direct Booking Dialog ──────────────────────────────────────────
// function DirectBookingDialog({
//   trip,
//   isOpen,
//   onClose,
// }: {
//   trip: Trip;
//   isOpen: boolean;
//   onClose: () => void;
// }) {
//   const firestore = useFirestore();
//   const { user } = useUser();
//   const { toast } = useToast();
//   const [loading, setLoading] = useState(false);
//   const [form, setForm] = useState({
//     name: '',
//     nationality: '',
//     documentNumber: '',
//     type: 'adult' as 'adult' | 'minor' | 'infant',
//     seats: 1,
//   });

//   const handleSubmit = async () => {
//     if (!firestore || !user) return;
//     if (!form.name.trim() || !form.nationality.trim() || !form.documentNumber.trim()) {
//       toast({ variant: 'destructive', title: 'يجب إدخال جميع البيانات' });
//       return;
//     }
//     if (form.seats > (trip.availableSeats || 0)) {
//       toast({ variant: 'destructive', title: 'عدد المقاعد أكبر من المتاح' });
//       return;
//     }

//     setLoading(true);
//     try {
//       // إنشاء حجز مباشر من الناقل
//       const bookingRef = await addDoc(collection(firestore, 'bookings'), {
//         tripId: trip.id,
//         carrierId: user.uid,
//         userId: user.uid, // الناقل هو من حجز
//         bookedByCarrier: true,
//         seats: form.seats,
//         passengersDetails: [{
//           name: form.name.trim(),
//           nationality: form.nationality.trim(),
//           documentNumber: form.documentNumber.trim(),
//           type: form.type,
//         }],
//         status: 'Confirmed', // مباشرة مؤكد
//         totalPrice: (trip.price || 0) * form.seats,
//         currency: trip.currency,
//         createdAt: serverTimestamp(),
//         updatedAt: serverTimestamp(),
//       });

//       // خصم المقاعد
//       await updateDoc(doc(firestore, 'trips', trip.id), {
//         availableSeats: increment(-form.seats),
//         bookingIds: [...(trip.bookingIds || []), bookingRef.id],
//         updatedAt: serverTimestamp(),
//       });

//       toast({ title: 'تم الحجز المباشر بنجاح ✅' });
//       onClose();
//       setForm({ name: '', nationality: '', documentNumber: '', type: 'adult', seats: 1 });
//     } catch (e: any) {
//       console.error(e);
//       toast({ variant: 'destructive', title: 'فشل الحجز', description: e?.message });
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <Dialog open={isOpen} onOpenChange={(o) => !loading && !o && onClose()}>
//       <DialogContent className="sm:max-w-md">
//         <DialogHeader>
//           <DialogTitle className="flex items-center gap-2">
//             <UserPlus className="h-5 w-5 text-primary" />
//             حجز مقعد مباشر
//           </DialogTitle>
//           <DialogDescription>
//             {getCityName(trip.origin, 'ar')} ← {getCityName(trip.destination, 'ar')} | متاح: {trip.availableSeats} مقعد
//           </DialogDescription>
//         </DialogHeader>

//         <div className="space-y-4 py-2">
//           <div className="space-y-2">
//             <Label>الاسم الكامل <span className="text-destructive">*</span></Label>
//             <Input placeholder="اسم الراكب" value={form.name}
//               onChange={(e) => setForm({ ...form, name: e.target.value })} disabled={loading} />
//           </div>
//           <div className="grid grid-cols-2 gap-3">
//             <div className="space-y-2">
//               <Label>الجنسية <span className="text-destructive">*</span></Label>
//               <Input placeholder="أردني / سوري..." value={form.nationality}
//                 onChange={(e) => setForm({ ...form, nationality: e.target.value })} disabled={loading} />
//             </div>
//             <div className="space-y-2">
//               <Label>رقم الوثيقة <span className="text-destructive">*</span></Label>
//               <Input placeholder="رقم الجواز / الهوية" value={form.documentNumber}
//                 onChange={(e) => setForm({ ...form, documentNumber: e.target.value })}
//                 disabled={loading} className="font-mono" />
//             </div>
//           </div>
//           <div className="grid grid-cols-2 gap-3">
//             <div className="space-y-2">
//               <Label>نوع الراكب</Label>
//               <Select value={form.type} onValueChange={(v: any) => setForm({ ...form, type: v })}>
//                 <SelectTrigger><SelectValue /></SelectTrigger>
//                 <SelectContent>
//                   <SelectItem value="adult">بالغ</SelectItem>
//                   <SelectItem value="minor">قاصر</SelectItem>
//                   <SelectItem value="infant">رضيع</SelectItem>
//                 </SelectContent>
//               </Select>
//             </div>
//             <div className="space-y-2">
//               <Label>عدد المقاعد</Label>
//               <Select value={String(form.seats)} onValueChange={(v) => setForm({ ...form, seats: Number(v) })}>
//                 <SelectTrigger><SelectValue /></SelectTrigger>
//                 <SelectContent>
//                   {Array.from({ length: trip.availableSeats || 1 }, (_, i) => i + 1).map(n => (
//                     <SelectItem key={n} value={String(n)}>{n}</SelectItem>
//                   ))}
//                 </SelectContent>
//               </Select>
//             </div>
//           </div>

//           <div className="bg-muted/40 rounded-lg p-3 text-sm">
//             <div className="flex justify-between">
//               <span className="text-muted-foreground">الإجمالي</span>
//               <span className="font-bold">{((trip.price || 0) * form.seats).toFixed(2)} {trip.currency}</span>
//             </div>
//           </div>
//         </div>

//         <DialogFooter className="gap-2">
//           <Button variant="secondary" onClick={onClose} disabled={loading}>إلغاء</Button>
//           <Button onClick={handleSubmit} disabled={loading}>
//             {loading ? <><Loader2 className="h-4 w-4 animate-spin ml-2" /> جاري الحجز...</> : <><UserPlus className="h-4 w-4 ml-2" /> تأكيد الحجز</>}
//           </Button>
//         </DialogFooter>
//       </DialogContent>
//     </Dialog>
//   );
// }

// // ── Passengers List ────────────────────────────────────────────────
// function TripPassengers({ trip }: { trip: Trip }) {
//   const firestore = useFirestore();
//   const { toast } = useToast();
//   const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
//   const [cancellingBookingId, setCancellingBookingId] = useState<string | null>(null);
//   const [loadingCancel, setLoadingCancel] = useState(false);

//   const bookingsQuery = useMemoFirebase(() => {
//     if (!firestore || !trip.id) return null;
//     return query(
//       collection(firestore, 'bookings'),
//       where('tripId', '==', trip.id),
//       where('status', 'in', ['Confirmed', 'Pending-Carrier-Confirmation', 'Pending-Payment'])
//     );
//   }, [firestore, trip.id]);

//   const { data: bookings } = useCollection<Booking>(bookingsQuery);
//   const allPassengers = (bookings || []).flatMap((b) =>
//     (b.passengersDetails || []).map((p, idx) => ({
//       ...p,
//       bookingId: b.id,
//       bookingStatus: b.status,
//       seats: b.seats,
//       passengerIndex: idx,
//       bookedByCarrier: b.bookedByCarrier || false,
//     }))
//   );
//   const handleCancelBooking = async () => {
//     if (!firestore || !cancellingBookingId) return;
//     setLoadingCancel(true);
//     try {
//       const booking = bookings?.find(b => b.id === cancellingBookingId);
//       if (!booking) return;

//       await updateDoc(doc(firestore, 'bookings', cancellingBookingId), {
//         status: 'Cancelled',
//         cancelledBy: 'carrier',
//         cancelledAt: serverTimestamp(),
//         updatedAt: serverTimestamp(),
//       });

//       await updateDoc(doc(firestore, 'trips', trip.id), {
//         availableSeats: increment(booking.seats),
//         updatedAt: serverTimestamp(),
//       });

//       // إشعار للمسافر
//       if (booking.userId) {
//         await addDoc(collection(firestore, 'notifications'), {
//           userId: booking.userId,
//           title: 'تم إلغاء حجزك 🚫',
//           message: 'قام الناقل بإلغاء حجزك.',
//           type: 'trip_update',
//           isRead: false,
//           createdAt: serverTimestamp(),
//         });
//       }

//       toast({ title: 'تم إلغاء الحجز ✅' });
//       setCancellingBookingId(null);
//       setSelectedIndex(null);
//     } catch (e: any) {
//       toast({ variant: 'destructive', title: 'فشل الإلغاء' });
//     } finally {
//       setLoadingCancel(false);
//     }
//   };

//   if (allPassengers.length === 0) {
//     return <p className="text-xs text-muted-foreground text-center py-2">لا يوجد مقاعد محجوزة بعد</p>;
//   }

//   return (
//     <>
//       <div className="space-y-2">
//         {allPassengers.map((p, i) => (
//           <div key={i}>
//             <button
//               onClick={() => setSelectedIndex(selectedIndex === i ? null : i)}
//               className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-muted/30 border hover:bg-muted/60 transition-colors text-sm"
//             >
//               <span className="flex items-center gap-2">
//                 <span className="font-mono text-xs text-muted-foreground">#{i + 1}</span>
//                 <span className="font-semibold">{p.name}</span>
//               </span>
//               <Badge variant={p.bookingStatus === 'Confirmed' ? 'default' : 'secondary'} className="text-[10px]">
//                 {p.bookingStatus === 'Confirmed' ? 'مؤكد' :
//                   p.bookingStatus === 'Pending-Carrier-Confirmation' ? 'بانتظار التأكيد' : 'بانتظار الدفع'}
//               </Badge>
//             </button>

//             {selectedIndex === i && (
//               <div className="bg-muted/20 border border-t-0 rounded-b-lg px-3 py-2 space-y-2 text-sm animate-in fade-in duration-150">
//                 <div className="flex justify-between">
//                   <span className="text-muted-foreground">عدد المقاعد</span>
//                   <span className="font-semibold">{p.seats} </span>
//                 </div>
//                 <div className="flex justify-between"><span className="text-muted-foreground">الجنسية</span><span className="font-semibold">{p.nationality}</span></div>
//                 <div className="flex justify-between"><span className="text-muted-foreground">رقم الوثيقة</span><span className="font-mono font-semibold">{p.documentNumber}</span></div>
//                 <div className="flex justify-between"><span className="text-muted-foreground">النوع</span>
//                   <span className="font-semibold">{p.type === 'adult' ? 'بالغ' : p.type === 'minor' ? 'قاصر' : 'رضيع'}</span>
//                 </div>
//                 {/* ✅ زرار إلغاء الحجز */}
//                 {p.bookedByCarrier && (
//                   <Button variant="destructive" size="sm" className="w-full gap-2 mt-1"
//                     onClick={() => setCancellingBookingId(p.bookingId)}>
//                     <Ban className="h-3.5 w-3.5" /> إلغاء حجز هذا الراكب
//                   </Button>
//                 )}
//               </div>
//             )}
//           </div>
//         ))}
//       </div>

//       {/* تأكيد الإلغاء */}
//       <AlertDialog open={!!cancellingBookingId} onOpenChange={(o) => !o && setCancellingBookingId(null)}>
//         <AlertDialogContent>
//           <AlertDialogHeader>
//             <AlertDialogTitle className="text-destructive flex items-center gap-2">
//               <AlertTriangle className="h-5 w-5" /> تأكيد إلغاء الحجز
//             </AlertDialogTitle>
//             <AlertDialogDescription>
//               هل أنت متأكد من إلغاء هذا الحجز؟ سيتم تحرير المقعد وإبلاغ المسافر.
//             </AlertDialogDescription>
//           </AlertDialogHeader>
//           <AlertDialogFooter>
//             <AlertDialogCancel disabled={loadingCancel}>تراجع</AlertDialogCancel>
//             <AlertDialogAction onClick={handleCancelBooking} disabled={loadingCancel} className="bg-destructive">
//               {loadingCancel ? <Loader2 className="h-4 w-4 animate-spin" /> : 'تأكيد الإلغاء'}
//             </AlertDialogAction>
//           </AlertDialogFooter>
//         </AlertDialogContent>
//       </AlertDialog>
//     </>
//   );
// }

// // ── Single Trip Card ───────────────────────────────────────────────
// function TripCard({ trip, onEdit, carrierProfile }: { trip: Trip; onEdit: (trip: Trip) => void; carrierProfile: UserProfile | null }) {
//   const locale = useLocale();
//   const [manifestOpen, setManifestOpen] = useState(false);
//   const [cancelOpen, setCancelOpen] = useState(false);
//   const [showBlockingAlert, setShowBlockingAlert] = useState(false);
//   const [directBookingOpen, setDirectBookingOpen] = useState(false);
//   const { isProcessing, completeTrip, cancelTrip } = useTripActions();

//   const isThisProcessing = isProcessing?.endsWith(trip.id);
//   const capacity = carrierProfile?.vehicleCapacity || (trip as any).vehicleCapacity || 0;
//   const available = trip.availableSeats ?? 0;
//   const booked = Math.max(0, capacity - available);
//   const fillPct = capacity > 0 ? Math.min(100, (booked / capacity) * 100) : 0;
//   const isFull = available <= 0;
//   const hasBookings = trip.bookingIds && trip.bookingIds.length > 0;

//   const statusColor =
//     trip.status === 'Planned' ? 'from-blue-600 to-blue-800' :
//       trip.status === 'In-Transit' ? 'from-green-600 to-green-800' :
//         'from-slate-700 to-slate-900';

//   return (
//     <>
//       <Card className="overflow-hidden border-0 shadow-md">
//         {/* Header */}
//         <div className={cn("p-4 text-white bg-gradient-to-r", statusColor)}>
//           <div className="flex justify-between items-start">
//             <h2 className="text-lg font-bold">
//               {getCityName(trip.origin, locale)}
//               <span className="mx-2 font-light opacity-70">←</span>
//               {getCityName(trip.destination, locale)}
//             </h2>
//             <Badge variant="outline" className="text-white border-white/40 text-[10px]">
//               {trip.status === 'Planned' ? 'مجدولة' : trip.status === 'In-Transit' ? 'في الطريق' : trip.status}
//             </Badge>
//           </div>
//           <div className="grid grid-cols-3 gap-2 mt-3 text-center">
//             <div className="bg-white/10 rounded-lg p-2">
//               <p className="text-[10px] opacity-70">رقم الرحلة</p>
//               <p className="font-mono font-bold text-sm">{trip.id.slice(-6).toUpperCase()}</p>
//             </div>
//             <div className="bg-white/10 rounded-lg p-2">
//               <p className="text-[10px] opacity-70">وقت الانطلاق</p>
//               <p className="font-bold text-sm">{formatDate(trip.departureDate, 'hh:mm a', locale)}</p>
//             </div>
//             <div className="bg-white/10 rounded-lg p-2">
//               <p className="text-[10px] opacity-70">التاريخ</p>
//               <p className="font-bold text-sm">{formatDate(trip.departureDate, 'dd/MM/yyyy', locale)}</p>
//             </div>
//           </div>
//         </div>

//         {/* Body */}
//         <div className="p-4 space-y-4 bg-white dark:bg-slate-950">
//           {/* شريط المقاعد */}
//           <div className="space-y-1">
//             <div className="h-3 w-full bg-secondary/50 rounded-full overflow-hidden border border-border/50">
//               <div className={cn("h-full transition-all duration-500", isFull ? "bg-red-500" : fillPct > 80 ? "bg-orange-500" : "bg-emerald-500")}
//                 style={{ width: `${fillPct}%` }} />
//             </div>
//           </div>


//           {/* المقاعد الفارغة + زرار الحجز المباشر */}
//           <div className="flex items-center justify-between">
//             <h3 className="text-sm font-bold flex items-center gap-2">
//               {isFull ? '🚫 الرحلة ممتلئة' : `🪑 المقاعد الفارغة: ${available}`}
//             </h3>
//             {/* ✅ زرار الحجز المباشر */}
//             {!isFull && (
//               <Button size="sm" variant="outline"
//                 className="gap-1.5 border-primary/40 text-primary hover:bg-primary/10 text-xs"
//                 onClick={() => setDirectBookingOpen(true)}>
//                 <UserPlus className="h-3.5 w-3.5" />
//                 يمكن الحجز لعملائك
//               </Button>
//             )}
//           </div>
//           {/* عميل يطلب الحجز معك */}

//           <div className="">
//             <div className="flex gap-1 items-center mb-2 ">
//               <UserCircle className='size-4 text-amber-100' />
//               <h3 className="text-sm font-bold flex items-center gap-2">
//                 عميل يطلب الحجز معك
//               </h3>
//             </div>

//             {/* ✅ زرار  تفاصيل عن الراكب */}
//             <TripPassengers trip={trip} />

//           </div>
//           {/* طلبات من سوق */}

//           <div className="">
//             <div className="flex gap-1 items-center mb-2 ">
//               <Store className='size-4 text-amber-100' />
//               <h3 className="text-sm font-bold flex items-center gap-2">
//                 طلبات من سوق
//               </h3>
//             </div>

//             {/* ✅ زرار  تفاصيل عن الراكب */}
//             <TripPassengers trip={trip} />

//           </div>


//           {/* المقاعد المحجوزة */}
//           <div>
//             <h3 className="text-sm font-bold mb-2 flex items-center gap-2">
//               <User className="h-4 w-4 text-primary" />
//               المقاعد المحجوزة ({booked})
//             </h3>
//             <TripPassengers trip={trip} />
//           </div>

//           {/* معلومات إضافية */}
//           <div className="grid grid-cols-2 gap-3 text-sm pt-1 border-t">
//             <div>
//               <p className="text-xs text-muted-foreground">السعر</p>
//               <p className="font-semibold">{trip.price} {trip.currency}</p>
//             </div>
//             <div>
//               <p className="text-xs text-muted-foreground">نقطة الالتقاء</p>
//               <p className="font-semibold text-xs truncate">{trip.meetingPoint || '—'}</p>
//             </div>
//           </div>

//           {/* الأزرار */}
//           {trip.status === 'In-Transit' ? (
//             <Button size="lg" className="w-full bg-green-600 hover:bg-green-700 text-white gap-2"
//               onClick={() => completeTrip(trip)} disabled={!!isThisProcessing}>
//               {isThisProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
//               إنهاء الرحلة
//             </Button>
//           ) : (
//             <div className="flex gap-2">
//               <Button variant="outline" size="sm" className="flex-1 gap-1"
//                 onClick={() => setManifestOpen(true)} disabled={!!isThisProcessing}>
//                 <User className="h-4 w-4" /> البيان
//               </Button>
//               <Button variant="ghost" size="icon"
//                 className={cn("h-9 w-9", hasBookings ? "text-muted-foreground opacity-40 cursor-not-allowed" : "text-blue-600")}
//                 onClick={() => !hasBookings && onEdit(trip)}
//                 disabled={!!isThisProcessing || !!hasBookings}
//                 title={hasBookings ? 'لا يمكن التعديل بعد وجود حجوزات' : 'تعديل'}>
//                 <Edit className="h-4 w-4" />
//               </Button>
//               <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-9 w-9"
//                 onClick={() => hasBookings ? setShowBlockingAlert(true) : setCancelOpen(true)}
//                 disabled={!!isThisProcessing}>
//                 <Trash2 className="h-4 w-4" />
//               </Button>
//             </div>
//           )}
//         </div>
//       </Card>

//       <DirectBookingDialog trip={trip} isOpen={directBookingOpen} onClose={() => setDirectBookingOpen(false)} />

//       <TripManifestDialog tripId={manifestOpen ? trip.id : null} trip={manifestOpen ? trip : null}
//         open={manifestOpen} onOpenChange={setManifestOpen} />

//       <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
//         <AlertDialogContent>
//           <AlertDialogHeader>
//             <AlertDialogTitle>تأكيد إلغاء الرحلة</AlertDialogTitle>
//             <AlertDialogDescription>هل أنت متأكد من إلغاء هذه الرحلة؟ لا يمكن التراجع عن هذا الإجراء.</AlertDialogDescription>
//           </AlertDialogHeader>
//           <AlertDialogFooter>
//             <AlertDialogCancel>تراجع</AlertDialogCancel>
//             <AlertDialogAction onClick={() => { cancelTrip(trip); setCancelOpen(false); }} className="bg-destructive">إلغاء الرحلة</AlertDialogAction>
//           </AlertDialogFooter>
//         </AlertDialogContent>
//       </AlertDialog>

//       <AlertDialog open={showBlockingAlert} onOpenChange={setShowBlockingAlert}>
//         <AlertDialogContent>
//           <AlertDialogHeader>
//             <AlertDialogTitle className="flex items-center gap-2 text-destructive">
//               <AlertTriangle className="h-5 w-5" /> قانون التمرير السيادي
//             </AlertDialogTitle>
//             <AlertDialogDescription className="space-y-2 pt-2">
//               <p className="font-bold text-foreground">لا يمكن إلغاء هذه الرحلة بسبب وجود ركاب مؤكدين.</p>
//               <p className="text-sm text-muted-foreground leading-relaxed">
//                 دستور "سفريات" يمنع ترك الركاب دون بديل. إذا كنت تواجه ظرفاً طارئاً، يرجى استخدام خاصية نقل الركاب.
//               </p>
//             </AlertDialogDescription>
//           </AlertDialogHeader>
//           <AlertDialogFooter>
//             <AlertDialogCancel>فهمت</AlertDialogCancel>
//           </AlertDialogFooter>
//         </AlertDialogContent>
//       </AlertDialog>
//     </>
//   );
// }


// function OpportunitiesPage({ opportunity }: { opportunity: Trip }) {
//   const t = useTranslations('opportunities');
//   const locale = useLocale();
//   const { user } = useUser();
//   const firestore = useFirestore();
//   const router = useRouter();
//   const travelerRef = useMemoFirebase(() =>
//     firestore ? doc(firestore, 'users', opportunity.userId) : null,
//     [firestore, opportunity.userId]
//   );
//   const { data: traveler } = useDoc<UserProfile>(travelerRef);

//   const isDirectRequest = opportunity.requestType === 'Direct' &&
//     opportunity.targetCarrierId === user?.uid;
//   const { profile, isEngaged, engagementType, activeEngagement, isLoading: isLoadingProfile } = useUserProfile();

//   const { isMarketActive, marketRule, status: subStatus } = useCarrierSubscription(profile);

//   // [SC-806 V5.8] Time Core Sterilization: Defer 'now' to effect
//   const [sessionNowISO, setSessionNowISO] = useState<string | null>(null);

//   useEffect(() => {
//     setSessionNowISO(new Date().toISOString());
//   }, []);

//   const activeTrip = (isEngaged && engagementType === 'ACTIVE_TRIP') ? activeEngagement?.data as Trip : null;

//   const carrierPlannedTripsQuery = useMemoFirebase(() => {
//     if (!firestore || !user?.uid) return null;
//     return query(
//       collection(firestore, 'trips'),
//       where('carrierId', '==', user.uid),
//       where('status', '==', 'Planned')
//     );
//   }, [firestore, user?.uid]);
//   const { data: carrierPlannedTrips } = useCollection<Trip>(carrierPlannedTripsQuery);

//   const {
//     selectedTrip,
//     isDialogOpen,
//     priceSuggestion,
//     isSuggestingPrice,
//     openOfferDialog,
//     setIsDialogOpen,
//     handleSuggestPrice,
//     handleSendOffer,
//   } = useOfferDialog();

//   const opportunitiesQuery = useMemoFirebase(() => {
//     if (!firestore || !user || !profile || !sessionNowISO || !isMarketActive) return null;

//     const constraints: any[] = [
//       where('status', '==', 'Awaiting-Offers'),
//       where('departureDate', '>=', sessionNowISO),
//       orderBy('departureDate', 'asc'),
//       limit(50)
//     ];

//     return query(collection(firestore, 'trips'), ...constraints);
//   }, [firestore, user, profile, sessionNowISO, isMarketActive]);

//   const { data: rawOpportunities, isLoading: isFetching } = useCollection<Trip>(opportunitiesQuery);// واحد

//   const myCategory = (profile as any)?.vehicleCategory || 'small';

//   const opportunities = useMemo(() => { //two
//     if (!rawOpportunities || !user) return [];

//     return rawOpportunities.filter(opportunity => {
//       const basicPass = opportunity.userId !== user.uid &&
//         (opportunity.passengers === undefined || opportunity.passengers <= (profile?.vehicleCapacity || 4)) &&
//         (!opportunity.preferredVehicle || opportunity.preferredVehicle === 'any' || opportunity.preferredVehicle === myCategory);

//       if (!basicPass) return false;

//       if (carrierPlannedTrips && carrierPlannedTrips.length > 0) {
//         const oppStart = new Date(opportunity.departureDate).getTime();
//         const oppEnd = oppStart + ((opportunity.estimatedDurationHours || 3) * 3600000);
//         const BUFFER_MS = 45 * 60000;

//         const hasConflict = carrierPlannedTrips.some(planned => {
//           if (planned.id === opportunity.id) return false;
//           const pStart = new Date(planned.departureDate).getTime();
//           const pEnd = pStart + ((planned.estimatedDurationHours || 3) * 3600000);
//           return (oppStart < (pEnd + BUFFER_MS)) && ((oppEnd + BUFFER_MS) > pStart);
//         });

//         if (hasConflict) return false;
//       }

//       return true;
//     });
//   }, [rawOpportunities, user, profile, myCategory, carrierPlannedTrips]);

// }


// // ── Main Export ────────────────────────────────────────────────────
// export function MyTripsList({ trips, isLoading, onEdit, carrierProfile }: MyTripsListProps) {
//   if (isLoading) return <div className="text-center py-10 text-muted-foreground">جاري التحميل...</div>;

//   if (!trips?.length) return (
//     <div className="text-center py-16 text-muted-foreground border-2 border-dashed rounded-lg bg-card col-span-full">
//       <Route className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
//       <p className="font-bold">لا توجد رحلات مجدولة</p>
//       <p className="text-sm mt-1">أضف رحلة جديدة للبدء</p>
//     </div>
//   );

//   return (
//     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//       {trips.map(trip => (
//         <TripCard key={trip.id} trip={trip} onEdit={onEdit} carrierProfile={carrierProfile} />
//       ))}
//     </div>
//   );
// }


'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Edit, Trash2, Loader2, CheckCircle2, AlertTriangle, User, Route, UserPlus, Ban, UserCircle, Store, Star } from 'lucide-react';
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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><UserPlus className="h-5 w-5 text-primary" /> حجز مقعد مباشر</DialogTitle>
          <DialogDescription>{getCityName(trip.origin, 'ar')} ← {getCityName(trip.destination, 'ar')} | متاح: {trip.availableSeats} مقعد</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>الاسم الكامل <span className="text-destructive">*</span></Label>
            <Input placeholder="اسم الراكب" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} disabled={loading} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>الجنسية <span className="text-destructive">*</span></Label>
              <Input placeholder="أردني / سوري..." value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} disabled={loading} />
            </div>
            <div className="space-y-2">
              <Label>رقم الوثيقة <span className="text-destructive">*</span></Label>
              <Input placeholder="رقم الجواز / الهوية" value={form.documentNumber} onChange={(e) => setForm({ ...form, documentNumber: e.target.value })} disabled={loading} className="font-mono" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>نوع الراكب</Label>
              <Select value={form.type} onValueChange={(v: any) => setForm({ ...form, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="adult">بالغ</SelectItem>
                  <SelectItem value="minor">قاصر</SelectItem>
                  <SelectItem value="infant">رضيع</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>عدد المقاعد</Label>
              <Select value={String(form.seats)} onValueChange={(v) => setForm({ ...form, seats: Number(v) })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Array.from({ length: trip.availableSeats || 1 }, (_, i) => i + 1).map(n => (
                    <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="bg-muted/40 rounded-lg p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">الإجمالي</span>
              <span className="font-bold">{((trip.price || 0) * form.seats).toFixed(2)} {trip.currency}</span>
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>إلغاء</Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? <><Loader2 className="h-4 w-4 animate-spin ml-2" /> جاري الحجز...</> : <><UserPlus className="h-4 w-4 ml-2" /> تأكيد الحجز</>}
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

  const bookingsQuery = useMemoFirebase(() => {
    if (!firestore || !trip.id) return null;
    return query(collection(firestore, 'bookings'), where('tripId', '==', trip.id), where('status', 'in', ['Confirmed', 'Pending-Carrier-Confirmation', 'Pending-Payment']));
  }, [firestore, trip.id]);

  const { data: bookings } = useCollection<Booking>(bookingsQuery);
  const allPassengers = (bookings || []).flatMap((b) =>
    (b.passengersDetails || []).map((p, idx) => ({ ...p, bookingId: b.id, bookingStatus: b.status, seats: b.seats, passengerIndex: idx, bookedByCarrier: b.bookedByCarrier || false }))
  );

  const handleCancelBooking = async () => {
    if (!firestore || !cancellingBookingId) return;
    setLoadingCancel(true);
    try {
      const booking = bookings?.find(b => b.id === cancellingBookingId);
      if (!booking) return;
      await updateDoc(doc(firestore, 'bookings', cancellingBookingId), { status: 'Cancelled', cancelledBy: 'carrier', cancelledAt: serverTimestamp(), updatedAt: serverTimestamp() });
      await updateDoc(doc(firestore, 'trips', trip.id), { availableSeats: increment(booking.seats), updatedAt: serverTimestamp() });
      if (booking.userId) {
        await addDoc(collection(firestore, 'notifications'), { userId: booking.userId, title: 'تم إلغاء حجزك 🚫', message: 'قام الناقل بإلغاء حجزك.', type: 'trip_update', isRead: false, createdAt: serverTimestamp() });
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

  if (allPassengers.length === 0) return <p className="text-xs text-muted-foreground text-center py-2">لا يوجد مقاعد محجوزة بعد</p>;

  return (
    <>
      <div className="space-y-2">
        {allPassengers.map((p, i) => (
          <div key={i}>
            <button onClick={() => setSelectedIndex(selectedIndex === i ? null : i)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-muted/30 border hover:bg-muted/60 transition-colors text-sm">
              <span className="flex items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground">#{i + 1}</span>
                <span className="font-semibold">{p.name}</span>
              </span>
              <Badge variant={p.bookingStatus === 'Confirmed' ? 'default' : 'secondary'} className="text-[10px]">
                {p.bookingStatus === 'Confirmed' ? 'مؤكد' : p.bookingStatus === 'Pending-Carrier-Confirmation' ? 'بانتظار التأكيد' : 'بانتظار الدفع'}
              </Badge>
            </button>
            {selectedIndex === i && (
              <div className="bg-muted/20 border border-t-0 rounded-b-lg px-3 py-2 space-y-2 text-sm animate-in fade-in duration-150">
                <div className="flex justify-between"><span className="text-muted-foreground">عدد المقاعد</span><span className="font-semibold">{p.seats}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">الجنسية</span><span className="font-semibold">{p.nationality}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">رقم الوثيقة</span><span className="font-mono font-semibold">{p.documentNumber}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">النوع</span><span className="font-semibold">{p.type === 'adult' ? 'بالغ' : p.type === 'minor' ? 'قاصر' : 'رضيع'}</span></div>
                {p.bookedByCarrier && (
                  <Button variant="destructive" size="sm" className="w-full gap-2 mt-1" onClick={() => setCancellingBookingId(p.bookingId)}>
                    <Ban className="h-3.5 w-3.5" /> إلغاء حجز هذا الراكب
                  </Button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      <AlertDialog open={!!cancellingBookingId} onOpenChange={(o) => !o && setCancellingBookingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive flex items-center gap-2"><AlertTriangle className="h-5 w-5" /> تأكيد إلغاء الحجز</AlertDialogTitle>
            <AlertDialogDescription>هل أنت متأكد من إلغاء هذا الحجز؟ سيتم تحرير المقعد وإبلاغ المسافر.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loadingCancel}>تراجع</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancelBooking} disabled={loadingCancel} className="bg-destructive">
              {loadingCancel ? <Loader2 className="h-4 w-4 animate-spin" /> : 'تأكيد الإلغاء'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ── صف طلب واحد ──
function OpportunityRow({ opportunity, carrierId, isOpen, onToggle, onOffer }: {
  opportunity: Trip; carrierId: string; isOpen: boolean; onToggle: () => void; onOffer: () => void;
}) {
  const firestore = useFirestore();
  const travelerRef = useMemoFirebase(() =>
    firestore ? doc(firestore, 'users', opportunity.userId) : null,
    [firestore, opportunity.userId]
  );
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
          <span className="font-semibold">{traveler?.firstName || 'مسافر'}</span>
          <span className="text-xs text-muted-foreground">• {opportunity.passengers} مقعد</span>
        </span>
        <div className="flex items-center gap-2">
          {isDirectRequest && (
            <Badge className="bg-primary text-[10px] gap-1"><Star className="h-3 w-3" /> طلب مخصص لك</Badge>
          )}
        </div>
      </button>
      {isOpen && (
        <div className="bg-muted/20 border border-t-0 rounded-b-lg px-3 py-3 space-y-2 text-sm animate-in fade-in duration-150">
          <div className="flex justify-between"><span className="text-muted-foreground">اسم المسافر</span><span className="font-semibold">{traveler?.firstName} {traveler?.lastName}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">عدد المقاعد</span><span className="font-semibold">{opportunity.passengers} مقعد</span></div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">نوع الطلب</span>
            <span className={cn("font-semibold", isDirectRequest ? "text-primary" : "text-muted-foreground")}>
              {isDirectRequest ? '⭐ مخصص لك' : 'عام للسوق'}
            </span>
          </div>
          {opportunity.notes && <div className="bg-muted/30 rounded p-2 text-xs text-muted-foreground">{opportunity.notes}</div>}
          <Button size="sm" className="w-full mt-2" onClick={onOffer}>إرسال عرض سعر للمسافر</Button>
        </div>
      )}
    </div>
  );
}

// ── ✅ طلبات Direct — عميل طلب الناقل بالاسم ──
function DirectOpportunities({ trip, carrierId }: { trip: Trip; carrierId: string }) {
  const firestore = useFirestore();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const { openOfferDialog, selectedTrip, isDialogOpen, setIsDialogOpen, priceSuggestion, isSuggestingPrice, handleSuggestPrice, handleSendOffer } = useOfferDialog();

  const q = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
      collection(firestore, 'trips'),
      where('status', '==', 'Awaiting-Offers'),
      where('origin', '==', trip.origin),
      where('destination', '==', trip.destination),
      where('requestType', '==', 'Direct'),
      where('targetCarrierId', '==', carrierId),
      limit(10)
    );
  }, [firestore, trip.origin, trip.destination, carrierId]);

  const { data: opps } = useCollection<Trip>(q);

  if (!opps || opps.length === 0) return <p className="text-xs text-muted-foreground text-center py-2">لا يوجد طلبات مباشرة لك حالياً</p>;

  return (
    <>
      <div className="space-y-2">
        {opps.map((opp, i) => (
          <OpportunityRow key={opp.id} opportunity={opp} carrierId={carrierId}
            isOpen={selectedIndex === i} onToggle={() => setSelectedIndex(selectedIndex === i ? null : i)}
            onOffer={() => openOfferDialog(opp)} />
        ))}
      </div>
      {selectedTrip && (
        <OfferDialog isOpen={isDialogOpen} onOpenChange={setIsDialogOpen} trip={selectedTrip}
          suggestion={priceSuggestion} isSuggestingPrice={isSuggestingPrice}
          onSuggestPrice={handleSuggestPrice} onSendOffer={handleSendOffer} />
      )}
    </>
  );
}

// ── ✅ طلبات General — طلبات عامة على نفس المسار ──
function GeneralOpportunities({ trip, carrierId }: { trip: Trip; carrierId: string }) {
  const firestore = useFirestore();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const { openOfferDialog, selectedTrip, isDialogOpen, setIsDialogOpen, priceSuggestion, isSuggestingPrice, handleSuggestPrice, handleSendOffer } = useOfferDialog();

  const q = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
      collection(firestore, 'trips'),
      where('status', '==', 'Awaiting-Offers'),
      where('origin', '==', trip.origin),
      where('destination', '==', trip.destination),
      where('requestType', '==', 'General'),
      limit(10)
    );
  }, [firestore, trip.origin, trip.destination]);

  const { data: opps } = useCollection<Trip>(q);

  if (!opps || opps.length === 0) return <p className="text-xs text-muted-foreground text-center py-2">لا يوجد طلبات عامة على هذا المسار</p>;

  return (
    <>
      <div className="space-y-2">
        {opps.map((opp, i) => (
          <OpportunityRow key={opp.id} opportunity={opp} carrierId={carrierId}
            isOpen={selectedIndex === i} onToggle={() => setSelectedIndex(selectedIndex === i ? null : i)}
            onOffer={() => openOfferDialog(opp)} />
        ))}
      </div>
      {selectedTrip && (
        <OfferDialog isOpen={isDialogOpen} onOpenChange={setIsDialogOpen} trip={selectedTrip}
          suggestion={priceSuggestion} isSuggestingPrice={isSuggestingPrice}
          onSuggestPrice={handleSuggestPrice} onSendOffer={handleSendOffer} />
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

  const isThisProcessing = isProcessing?.endsWith(trip.id);
  const capacity = carrierProfile?.vehicleCapacity || (trip as any).vehicleCapacity || 0;
  const available = trip.availableSeats ?? 0;
  const booked = Math.max(0, capacity - available);
  const fillPct = capacity > 0 ? Math.min(100, (booked / capacity) * 100) : 0;
  const isFull = available <= 0;
  const hasBookings = trip.bookingIds && trip.bookingIds.length > 0;
  const carrierId = user?.uid || '';

  const statusColor =
    trip.status === 'Planned' ? 'from-blue-600 to-blue-800' :
      trip.status === 'In-Transit' ? 'from-green-600 to-green-800' :
        'from-slate-700 to-slate-900';

  return (
    <>
      <Card className="overflow-hidden border-0 shadow-md">
        <div className={cn("p-4 text-white bg-gradient-to-r", statusColor)}>
          <div className="flex justify-between items-start">
            <h2 className="text-lg font-bold">
              {getCityName(trip.origin, locale)}<span className="mx-2 font-light opacity-70">←</span>{getCityName(trip.destination, locale)}
            </h2>
            <Badge variant="outline" className="text-white border-white/40 text-[10px]">
              {trip.status === 'Planned' ? 'مجدولة' : trip.status === 'In-Transit' ? 'في الطريق' : trip.status}
            </Badge>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-3 text-center">
            <div className="bg-white/10 rounded-lg p-2">
              <p className="text-[10px] opacity-70">رقم الرحلة</p>
              <p className="font-mono font-bold text-sm">{trip.id.slice(-6).toUpperCase()}</p>
            </div>
            <div className="bg-white/10 rounded-lg p-2">
              <p className="text-[10px] opacity-70">وقت الانطلاق</p>
              <p className="font-bold text-sm">{formatDate(trip.departureDate, 'hh:mm a', locale)}</p>
            </div>
            <div className="bg-white/10 rounded-lg p-2">
              <p className="text-[10px] opacity-70">التاريخ</p>
              <p className="font-bold text-sm">{formatDate(trip.departureDate, 'dd/MM/yyyy', locale)}</p>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-4 bg-white dark:bg-slate-950">
          {/* شريط المقاعد */}
          <div className="h-3 w-full bg-secondary/50 rounded-full overflow-hidden border border-border/50">
            <div className={cn("h-full transition-all duration-500", isFull ? "bg-red-500" : fillPct > 80 ? "bg-orange-500" : "bg-emerald-500")}
              style={{ width: `${fillPct}%` }} />
          </div>

          {/* المقاعد الفارغة + زرار الحجز المباشر */}
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">{isFull ? '🚫 الرحلة ممتلئة' : `🪑 المقاعد الفارغة: ${available}`}</h3>
            {!isFull && (
              <Button size="sm" variant="outline" className="gap-1.5 border-primary/40 text-primary hover:bg-primary/10 text-xs" onClick={() => setDirectBookingOpen(true)}>
                <UserPlus className="h-3.5 w-3.5" /> يمكن الحجز لعملائك
              </Button>
            )}
          </div>

          {/* ✅ عميل طلب الناقل بالاسم — Direct */}
          <div className="space-y-2">
            <div className="flex gap-1 items-center">
              <UserCircle className="size-4 text-primary" />
              <h3 className="text-sm font-bold">عميل يطلب الحجز معك</h3>
            </div>
            <DirectOpportunities trip={trip} carrierId={carrierId} />
          </div>

          {/* ✅ طلبات عامة من السوق — General */}
          <div className="space-y-2">
            <div className="flex gap-1 items-center">
              <Store className="size-4 text-amber-500" />
              <h3 className="text-sm font-bold">طلبات من السوق</h3>
            </div>
            <GeneralOpportunities trip={trip} carrierId={carrierId} />
          </div>

          {/* المقاعد المحجوزة */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <User className="h-4 w-4 text-primary" /> المقاعد المحجوزة ({booked})
            </h3>
            <TripPassengers trip={trip} />
          </div>

          {/* معلومات إضافية */}
          <div className="grid grid-cols-2 gap-3 text-sm pt-1 border-t">
            <div><p className="text-xs text-muted-foreground">السعر</p><p className="font-semibold">{trip.price} {trip.currency}</p></div>
            <div><p className="text-xs text-muted-foreground">نقطة الالتقاء</p><p className="font-semibold text-xs truncate">{trip.meetingPoint || '—'}</p></div>
          </div>

          {/* الأزرار */}
          {trip.status === 'In-Transit' ? (
            <Button size="lg" className="w-full bg-green-600 hover:bg-green-700 text-white gap-2" onClick={() => completeTrip(trip)} disabled={!!isThisProcessing}>
              {isThisProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} إنهاء الرحلة
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1 gap-1" onClick={() => setManifestOpen(true)} disabled={!!isThisProcessing}>
                <User className="h-4 w-4" /> البيان
              </Button>
              <Button variant="ghost" size="icon"
                className={cn("h-9 w-9", hasBookings ? "text-muted-foreground opacity-40 cursor-not-allowed" : "text-blue-600")}
                onClick={() => !hasBookings && onEdit(trip)} disabled={!!isThisProcessing || !!hasBookings}>
                <Edit className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 h-9 w-9"
                onClick={() => hasBookings ? setShowBlockingAlert(true) : setCancelOpen(true)} disabled={!!isThisProcessing}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </Card>

      <DirectBookingDialog trip={trip} isOpen={directBookingOpen} onClose={() => setDirectBookingOpen(false)} />
      <TripManifestDialog tripId={manifestOpen ? trip.id : null} trip={manifestOpen ? trip : null} open={manifestOpen} onOpenChange={setManifestOpen} />

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد إلغاء الرحلة</AlertDialogTitle>
            <AlertDialogDescription>هل أنت متأكد من إلغاء هذه الرحلة؟ لا يمكن التراجع عن هذا الإجراء.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>تراجع</AlertDialogCancel>
            <AlertDialogAction onClick={() => { cancelTrip(trip); setCancelOpen(false); }} className="bg-destructive">إلغاء الرحلة</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showBlockingAlert} onOpenChange={setShowBlockingAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive"><AlertTriangle className="h-5 w-5" /> قانون التمرير السيادي</AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 pt-2">
              <p className="font-bold text-foreground">لا يمكن إلغاء هذه الرحلة بسبب وجود ركاب مؤكدين.</p>
              <p className="text-sm text-muted-foreground">دستور "سفريات" يمنع ترك الركاب دون بديل.</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>فهمت</AlertDialogCancel></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ── Main Export ────────────────────────────────────────────────────
export function MyTripsList({ trips, isLoading, onEdit, carrierProfile }: MyTripsListProps) {
  if (isLoading) return <div className="text-center py-10 text-muted-foreground">جاري التحميل...</div>;

  if (!trips?.length) return (
    <div className="text-center py-16 text-muted-foreground border-2 border-dashed rounded-lg bg-card col-span-full">
      <Route className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
      <p className="font-bold">لا توجد رحلات مجدولة</p>
      <p className="text-sm mt-1">أضف رحلة جديدة للبدء</p>
    </div>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {trips.map(trip => (
        <TripCard key={trip.id} trip={trip} onEdit={onEdit} carrierProfile={carrierProfile} />
      ))}
    </div>
  );
}