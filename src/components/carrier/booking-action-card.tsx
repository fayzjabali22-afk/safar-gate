
// // 'use client';
// // import { useState } from 'react';
// // import type { Booking, UserProfile } from '@/lib/data';
// // import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
// // import { Button } from '@/components/ui/button';
// // import {
// //   Ticket, User, Loader2, CheckCircle2, XCircle, MessageSquare,
// //   Users, Zap, FileDigit, ShieldCheck
// // } from 'lucide-react';
// // import {
// //   Accordion, AccordionContent, AccordionItem, AccordionTrigger
// // } from '@/components/ui/accordion';
// // import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
// // import { Badge } from '@/components/ui/badge';
// // import { Skeleton } from '@/components/ui/skeleton';
// // import { ChatDialog } from '@/components/chat/chat-dialog';
// // import { useFirestore, useUser, useDoc, useMemoFirebase } from '@/firebase';
// // import { useToast } from '@/hooks/use-toast';
// // import { cn, triggerHaptic } from '@/lib/utils';
// // import { useTripActions } from '@/hooks/use-trip-actions';
// // import { doc, updateDoc, serverTimestamp, setDoc, arrayUnion } from 'firebase/firestore';

// // interface BookingActionCardProps {
// //   booking: Booking;
// //   onReject: (bookingId: string) => Promise<void>;
// // }

// // /**
// //  * @component BookingActionCard
// //  * @description THE RECONSTRUCTED CARRIER ACTION CARD (V20.0 - LUXURY EDITION)
// //  * [SCR-061]: Injected "Deposit Voucher Verification" hub.
// //  * [SCR-066]: Visual harmonization with high-contrast luxury theme.
// //  */
// // export function BookingActionCard({ booking, onReject }: BookingActionCardProps) {
// //   const [loading, setLoading] = useState(false);
// //   const [isChatOpen, setIsChatOpen] = useState(false);
// //   const [isGroupChatOpen, setIsGroupChatOpen] = useState(false);
// //   const firestore = useFirestore();
// //   const { user } = useUser();
// //   const { toast } = useToast();
// //   const { verifyBookingReceipt, isProcessing } = useTripActions();

// //   const travelerRef = useMemoFirebase(() => {
// //     if (!firestore || !booking.userId) return null;
// //     return doc(firestore, 'users', booking.userId);
// //   }, [firestore, booking.userId]);

// //   const { data: travelerProfile, isLoading: isLoadingTraveler } = useDoc<UserProfile>(travelerRef);

// //   const isGhost = !travelerProfile || travelerProfile.isDeactivated;
// //   const travelerProfileName = [travelerProfile?.firstName, travelerProfile?.lastName].filter(Boolean).join(' ').trim()
// //     || travelerProfile?.fullName
// //     || travelerProfile?.displayName;
// //   const displayName = isGhost
// //     ? booking.passengersDetails?.[0]?.name || 'مسافر (غير معرف)'
// //     : travelerProfileName || booking.passengersDetails?.[0]?.name || 'مسافر';

// //   const getTicketId = (index: number) => `#${booking.id.slice(-4).toUpperCase()}-${index + 1}`;
// //   const depositAmount = (booking.totalPrice * 0.10).toFixed(2); // Example logic
// //   const remainingAmount = (booking.totalPrice - parseFloat(depositAmount)).toFixed(2);

// //   const handleAccept = async () => {
// //     if (!firestore || !user) return;
// //     setLoading(true);
// //     triggerHaptic('success');
// //     try {
// //       const bookingRef = doc(firestore, 'bookings', booking.id);
// //       await updateDoc(bookingRef, {
// //         status: 'Pending-Payment',
// //         updatedAt: serverTimestamp(),
// //       });

// //       const groupChatRef = doc(firestore, 'chats', booking.tripId);
// //       await setDoc(groupChatRef, {
// //         id: booking.tripId,
// //         isGroupChat: true,
// //         tripId: booking.tripId,
// //         participants: arrayUnion(user.uid, booking.userId),
// //         isClosed: false,
// //         lastMessage: `انضم ${displayName} للرحلة`,
// //         lastMessageSenderId: 'system',
// //         lastMessageTimestamp: serverTimestamp(),
// //       }, { merge: true });

// //       toast({ title: 'تم قبول الحجز بنجاح ✅' });
// //     } catch (error: any) {
// //       toast({ variant: 'destructive', title: 'خطأ في العملية', description: error?.message });
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   const handleReject = async () => {
// //     triggerHaptic('heavy');
// //     setLoading(true);
// //     await onReject(booking.id);
// //     setLoading(false);
// //   };

// //   const isThisProcessing = isProcessing === `verify-${booking.id}`;

// //   return (
// //     <>
// //       <Card className={cn(
// //         "overflow-hidden border-2 transition-all duration-500 rounded-[2.5rem] bg-card/40 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.6)] relative group",
// //         booking.status === 'Pending-Payment-Verification' ? "border-blue-500/40" : "border-primary/10 hover:border-primary/40"
// //       )}>
// //         <div className={cn(
// //           "absolute top-0 right-0 w-1.5 h-full transition-all duration-700",
// //           booking.status === 'Pending-Payment-Verification' ? "bg-blue-500 animate-pulse" : "bg-primary/40 group-hover:bg-primary"
// //         )} />

// //         <CardHeader className="p-6 pb-4">
// //           <div className="flex justify-between items-start">
// //             <div className="flex items-center gap-4">
// //               {isLoadingTraveler ? (
// //                 <Skeleton className="h-16 w-16 rounded-full bg-white/5" />
// //               ) : (
// //                 <div className="relative">
// //                   <Avatar className="h-16 w-16 border-2 border-background shadow-2xl ring-1 ring-white/10">
// //                     <AvatarImage src={travelerProfile?.photoURL || ""} alt="User Avatar" />
// //                     <AvatarFallback className="bg-primary/10 text-primary font-black italic">{displayName?.charAt(0)}</AvatarFallback>
// //                   </Avatar>
// //                   <div className="absolute -bottom-1 -right-1 bg-background p-1.5 rounded-full border border-primary/20 shadow-lg">
// //                     <User className="h-3 w-3 text-primary" />
// //                   </div>
// //                 </div>
// //               )}
// //               <div className="flex flex-col">
// //                 <span className={cn("font-black text-xl tracking-tighter italic uppercase text-white", isGhost && "text-muted-foreground")}>
// //                   {displayName}
// //                 </span>
// //                 <div className="flex items-center gap-2 mt-1.5">
// //                   <Badge className="bg-white/5 text-white border-white/10 font-black text-[9px] px-2 h-5 tracking-tighter">{booking.seats} مقاعد</Badge>
// //                   <span className="text-[8px] font-black text-muted-foreground uppercase tracking-widest opacity-40">#REQ-{booking.id.slice(-4).toUpperCase()}</span>
// //                 </div>
// //               </div>
// //             </div>

// //             <div className="flex gap-2">
// //               <Button variant="outline" size="icon" className="h-11 w-11 rounded-2xl border-white/10 bg-white/5 hover:bg-primary hover:text-black transition-all"
// //                 onClick={() => !isGhost && setIsChatOpen(true)} disabled={isGhost || isLoadingTraveler}>
// //                 <MessageSquare className="h-5 w-5" />
// //               </Button>
// //               <Button variant="outline" size="icon" className="h-11 w-11 rounded-2xl border-blue-500/20 bg-blue-500/5 hover:bg-blue-500 hover:text-white transition-all"
// //                 onClick={() => setIsGroupChatOpen(true)}>
// //                 <Users className="h-5 w-5" />
// //               </Button>
// //             </div>
// //           </div>
// //         </CardHeader>

// //         <CardContent className="p-0">
// //           <Accordion type="single" collapsible className="w-full">
// //             <AccordionItem value="details" className="border-b-0">
// //               <AccordionTrigger className="px-6 py-4 text-[9px] font-black uppercase tracking-[0.3em] text-primary/60 hover:no-underline bg-white/5 transition-colors group-hover:text-primary">
// //                 <div className="flex items-center gap-2">
// //                   <Zap className="h-3.5 w-3.5" /><span>مصفوفة البيانات والمالية</span>
// //                 </div>
// //               </AccordionTrigger>
// //               <AccordionContent className="px-6 py-6 space-y-6 animate-in slide-in-from-top-2 duration-500">
// //                 <div className="grid grid-cols-3 gap-3 text-center bg-black/60 p-5 rounded-[2rem] border border-white/5 shadow-2xl relative overflow-hidden">
// //                   <div className="space-y-1">
// //                     <p className="text-[8px] font-black text-muted-foreground uppercase tracking-tighter">الإجمالي</p>
// //                     <p className="font-black text-base text-white tracking-tighter">{booking.totalPrice} {booking.currency}</p>
// //                   </div>
// //                   <div className="space-y-1 border-r border-l border-white/10">
// //                     <p className="text-[8px] font-black text-emerald-500 uppercase tracking-tighter">المدفوع</p>
// //                     <p className="font-black text-base text-emerald-500 tracking-tighter">{depositAmount}</p>
// //                   </div>
// //                   <div className="space-y-1">
// //                     <p className="text-[8px] font-black text-orange-500 uppercase tracking-tighter">التحصيل</p>
// //                     <p className="font-black text-base text-orange-500 tracking-tighter">{remainingAmount}</p>
// //                   </div>
// //                 </div>

// //                 <div className="space-y-3">
// //                   <h4 className="text-[10px] font-black flex items-center gap-2 text-primary/80 uppercase tracking-[0.2em]">
// //                     <Ticket className="h-3.5 w-3.5" /> سجل المهمة المعتمد
// //                   </h4>
// //                   <div className="grid gap-2">
// //                     {booking.passengersDetails?.map((p, i) => (
// //                       <div key={i} className="flex justify-between items-center p-4 bg-white/5 border border-white/10 rounded-2xl hover:border-primary/20 transition-all">
// //                         <span className="font-mono text-[9px] text-primary/40 bg-black/60 px-3 py-1 rounded-lg border border-white/5">{getTicketId(i)}</span>
// //                         <span className="font-black text-sm text-white/90 italic">{p.name}</span>
// //                         <Badge variant="outline" className="text-[8px] font-black uppercase tracking-widest bg-black/40 border-white/10 text-muted-foreground">{p.type}</Badge>
// //                       </div>
// //                     ))}
// //                   </div>
// //                 </div>
// //               </AccordionContent>
// //             </AccordionItem>
// //           </Accordion>
// //         </CardContent>

// //         {booking.status === 'Pending-Payment-Verification' && (
// //           <CardFooter className="bg-blue-500/5 p-8 flex flex-col gap-6 border-t border-blue-500/20">
// //             <div className="w-full flex flex-col items-center gap-2 py-6 bg-blue-500/10 border-2 border-dashed border-blue-500/30 rounded-[2.5rem] animate-in zoom-in shadow-2xl relative overflow-hidden">
// //               <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.4em] flex items-center gap-2">
// //                 <FileDigit className="h-4 w-4" /> السند الرقمي للمطابقة
// //               </span>
// //               <span className="text-4xl font-black font-mono text-blue-400 tracking-[0.2em] drop-shadow-[0_0_15px_rgba(59,130,246,0.5)]">
// //                 {booking.depositVoucherId || '---'}
// //               </span>
// //             </div>
// //             <Button
// //               className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white gap-4 font-black text-xl rounded-3xl shadow-[0_20px_50px_rgba(37,99,235,0.4)] transition-all active:scale-95"
// //               onClick={() => { triggerHaptic('success'); verifyBookingReceipt(booking); }}
// //               disabled={isThisProcessing}
// //             >
// //               {isThisProcessing ? <Loader2 className="h-7 w-7 animate-spin" /> : <><ShieldCheck className="h-7 w-7" /> ختم ومصادقة الاستلام ✅</>}
// //             </Button>
// //           </CardFooter>
// //         )}

// //         {booking.status === 'Pending-Carrier-Confirmation' && (
// //           <CardFooter className="bg-black/40 p-6 flex gap-4 border-t border-white/5 backdrop-blur-3xl">
// //             <Button className="flex-1 h-14 bg-green-600 hover:bg-green-700 text-white font-black text-lg rounded-2xl shadow-[0_10px_30px_rgba(22,163,74,0.3)] transition-all" onClick={handleAccept} disabled={loading}>
// //               {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : <><CheckCircle2 className="h-6 w-6 ml-2" /> قبول المهمة</>}
// //             </Button>
// //             <Button variant="outline" className="flex-1 h-14 border-red-500/20 text-red-500 font-black text-lg rounded-2xl bg-red-500/5 hover:bg-red-500" disabled={loading} onClick={handleReject}>
// //               <XCircle className="h-6 w-6 ml-2" /> رفض
// //             </Button>
// //           </CardFooter>
// //         )}
// //       </Card>

// //       <ChatDialog isOpen={isChatOpen} onOpenChange={setIsChatOpen}
// //         bookingId={booking.id} otherPartyId={booking.userId} otherPartyName={displayName || 'المسافر'} chatType='private' />

// //       <ChatDialog isOpen={isGroupChatOpen} onOpenChange={setIsGroupChatOpen}
// //         trip={{ id: booking.tripId } as any} chatType='group' />
// //     </>
// //   );
// // }


// 'use client';
// import { useState } from 'react';
// import type { Booking, UserProfile } from '@/lib/data';
// import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
// import { Button } from '@/components/ui/button';
// import {
//   Ticket, User, Loader2, CheckCircle2, XCircle, MessageSquare,
//   Users, Zap, FileDigit, ShieldCheck, Briefcase, Phone, CreditCard
// } from 'lucide-react';
// import {
//   Accordion, AccordionContent, AccordionItem, AccordionTrigger
// } from '@/components/ui/accordion';
// import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
// import { Badge } from '@/components/ui/badge';
// import { Skeleton } from '@/components/ui/skeleton';
// import { ChatDialog } from '@/components/chat/chat-dialog';
// import { useFirestore, useUser, useDoc, useMemoFirebase } from '@/firebase';
// import { useToast } from '@/hooks/use-toast';
// import { cn, triggerHaptic } from '@/lib/utils';
// import { useTripActions } from '@/hooks/use-trip-actions';
// import { doc, updateDoc, serverTimestamp, setDoc, arrayUnion } from 'firebase/firestore';

// interface BookingActionCardProps {
//   booking: Booking;
//   onReject: (bookingId: string) => Promise<void>;
// }

// /**
//  * @component BookingActionCard
//  * @description THE RECONSTRUCTED CARRIER ACTION CARD (V20.0 - LUXURY EDITION)
//  * [SCR-061]: Injected "Deposit Voucher Verification" hub.
//  * [SCR-066]: Visual harmonization with high-contrast luxury theme.
//  */
// export function BookingActionCard({ booking, onReject }: BookingActionCardProps) {
//   const [loading, setLoading] = useState(false);
//   const [isChatOpen, setIsChatOpen] = useState(false);
//   const [isGroupChatOpen, setIsGroupChatOpen] = useState(false);
//   const firestore = useFirestore();
//   const { user } = useUser();
//   const { toast } = useToast();
//   const { verifyBookingReceipt, isProcessing } = useTripActions();

//   const travelerRef = useMemoFirebase(() => {
//     if (!firestore || !booking.userId) return null;
//     return doc(firestore, 'users', booking.userId);
//   }, [firestore, booking.userId]);

//   const { data: travelerProfile, isLoading: isLoadingTraveler } = useDoc<UserProfile>(travelerRef);

//   const isGhost = !travelerProfile || travelerProfile.isDeactivated;
//   const travelerProfileName = [travelerProfile?.firstName, travelerProfile?.lastName].filter(Boolean).join(' ').trim()
//     || travelerProfile?.fullName
//     || travelerProfile?.displayName;
//   const displayName = isGhost
//     ? booking.passengersDetails?.[0]?.name || 'مسافر (غير معرف)'
//     : travelerProfileName || booking.passengersDetails?.[0]?.name || 'مسافر';

//   const getTicketId = (index: number) => `#${booking.id.slice(-4).toUpperCase()}-${index + 1}`;
//   const depositAmount = (booking.totalPrice * 0.10).toFixed(2); // Example logic
//   const remainingAmount = (booking.totalPrice - parseFloat(depositAmount)).toFixed(2);

//   const handleAccept = async () => {
//     if (!firestore || !user) return;
//     setLoading(true);
//     triggerHaptic('success');
//     try {
//       const bookingRef = doc(firestore, 'bookings', booking.id);
//       await updateDoc(bookingRef, {
//         status: 'Pending-Payment',
//         updatedAt: serverTimestamp(),
//       });

//       // [SCR-ABF]: تخصيم كرسي من رحلة الناقل لما يوافق
//       if (booking.tripId) {
//         const { increment: fsIncrement } = await import('firebase/firestore');
//         await updateDoc(doc(firestore, 'trips', booking.tripId), {
//           availableSeats: fsIncrement(-booking.seats),
//           updatedAt: serverTimestamp(),
//         });
//       }

//       const groupChatRef = doc(firestore, 'chats', booking.tripId);
//       await setDoc(groupChatRef, {
//         id: booking.tripId,
//         isGroupChat: true,
//         tripId: booking.tripId,
//         participants: arrayUnion(user.uid, booking.userId),
//         isClosed: false,
//         lastMessage: `انضم ${displayName} للرحلة`,
//         lastMessageSenderId: 'system',
//         lastMessageTimestamp: serverTimestamp(),
//       }, { merge: true });

//       // [SCR-ABF]: إشعار للوكيل إن الناقل وافق
//       if (booking.bookedByAgent && booking.agentId) {
//         const { collection: fsCollection, addDoc: fsAddDoc } = await import('firebase/firestore');
//         await fsAddDoc(fsCollection(doc(firestore, 'users', booking.agentId), 'notifications'), {
//           userId: booking.agentId,
//           title: 'وافق الناقل على حجزك ✅',
//           message: `تمَّ قبول حجز ${booking.seats} مقعد — الرحلة في حالة انتظار الدفع من المسافر`,
//           type: 'carrier_accepted_agent_booking',
//           bookingId: booking.id,
//           tripId: booking.tripId,
//           isRead: false,
//           link: `/${booking.tripId}`,
//           createdAt: serverTimestamp(),
//         });
//       }

//       toast({ title: 'تم قبول الحجز بنجاح ✅' });
//     } catch (error: any) {
//       toast({ variant: 'destructive', title: 'خطأ في العملية', description: error?.message });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleReject = async () => {
//     triggerHaptic('heavy');
//     setLoading(true);
//     await onReject(booking.id);
//     setLoading(false);
//   };

//   const isThisProcessing = isProcessing === `verify-${booking.id}`;

//   return (
//     <>
//       <Card className={cn(
//         "overflow-hidden border-2 transition-all duration-500 rounded-[2.5rem] bg-card/40 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.6)] relative group",
//         booking.status === 'Pending-Payment-Verification' ? "border-blue-500/40" : "border-primary/10 hover:border-primary/40"
//       )}>
//         <div className={cn(
//           "absolute top-0 right-0 w-1.5 h-full transition-all duration-700",
//           booking.status === 'Pending-Payment-Verification' ? "bg-blue-500 animate-pulse" : "bg-primary/40 group-hover:bg-primary"
//         )} />

//         <CardHeader className="p-6 pb-4">
//           <div className="flex justify-between items-start">
//             <div className="flex items-center gap-4">
//               {isLoadingTraveler ? (
//                 <Skeleton className="h-16 w-16 rounded-full bg-white/5" />
//               ) : (
//                 <div className="relative">
//                   <Avatar className="h-16 w-16 border-2 border-background shadow-2xl ring-1 ring-white/10">
//                     <AvatarImage src={travelerProfile?.photoURL || ""} alt="User Avatar" />
//                     <AvatarFallback className="bg-primary/10 text-primary font-black italic">{displayName?.charAt(0)}</AvatarFallback>
//                   </Avatar>
//                   <div className="absolute -bottom-1 -right-1 bg-background p-1.5 rounded-full border border-primary/20 shadow-lg">
//                     <User className="h-3 w-3 text-primary" />
//                   </div>
//                 </div>
//               )}
//               <div className="flex flex-col">
//                 <span className={cn("font-black text-xl tracking-tighter italic uppercase text-white", isGhost && "text-muted-foreground")}>
//                   {displayName}
//                 </span>
//                 <div className="flex items-center gap-2 mt-1.5">
//                   <Badge className="bg-white/5 text-white border-white/10 font-black text-[9px] px-2 h-5 tracking-tighter">{booking.seats} مقاعد</Badge>
//                   <span className="text-[8px] font-black text-muted-foreground uppercase tracking-widest opacity-40">#REQ-{booking.id.slice(-4).toUpperCase()}</span>
//                 </div>
//               </div>
//             </div>

//             <div className="flex gap-2">
//               <Button variant="outline" size="icon" className="h-11 w-11 rounded-2xl border-white/10 bg-white/5 hover:bg-primary hover:text-black transition-all"
//                 onClick={() => !isGhost && setIsChatOpen(true)} disabled={isGhost || isLoadingTraveler}>
//                 <MessageSquare className="h-5 w-5" />
//               </Button>
//               <Button variant="outline" size="icon" className="h-11 w-11 rounded-2xl border-blue-500/20 bg-blue-500/5 hover:bg-blue-500 hover:text-white transition-all"
//                 onClick={() => setIsGroupChatOpen(true)}>
//                 <Users className="h-5 w-5" />
//               </Button>
//             </div>
//           </div>
//         </CardHeader>

//         <CardContent className="p-0">
//           <Accordion type="single" collapsible className="w-full">
//             <AccordionItem value="details" className="border-b-0">
//               <AccordionTrigger className="px-6 py-4 text-[9px] font-black uppercase tracking-[0.3em] text-primary/60 hover:no-underline bg-white/5 transition-colors group-hover:text-primary">
//                 <div className="flex items-center gap-2">
//                   <Zap className="h-3.5 w-3.5" /><span>مصفوفة البيانات والمالية</span>
//                 </div>
//               </AccordionTrigger>
//               <AccordionContent className="px-6 py-6 space-y-6 animate-in slide-in-from-top-2 duration-500">
//                 <div className="grid grid-cols-3 gap-3 text-center bg-black/60 p-5 rounded-[2rem] border border-white/5 shadow-2xl relative overflow-hidden">
//                   <div className="space-y-1">
//                     <p className="text-[8px] font-black text-muted-foreground uppercase tracking-tighter">الإجمالي</p>
//                     <p className="font-black text-base text-white tracking-tighter">{booking.totalPrice} {booking.currency}</p>
//                   </div>
//                   <div className="space-y-1 border-r border-l border-white/10">
//                     <p className="text-[8px] font-black text-emerald-500 uppercase tracking-tighter">المدفوع</p>
//                     <p className="font-black text-base text-emerald-500 tracking-tighter">{depositAmount}</p>
//                   </div>
//                   <div className="space-y-1">
//                     <p className="text-[8px] font-black text-orange-500 uppercase tracking-tighter">التحصيل</p>
//                     <p className="font-black text-base text-orange-500 tracking-tighter">{remainingAmount}</p>
//                   </div>
//                 </div>

//                 <div className="space-y-3">
//                   <h4 className="text-[10px] font-black flex items-center gap-2 text-primary/80 uppercase tracking-[0.2em]">
//                     <Ticket className="h-3.5 w-3.5" /> سجل المهمة المعتمد
//                   </h4>
//                   <div className="grid gap-2">
//                     {booking.passengersDetails?.map((p: any, i) => {
//                       const name = p.name || p.passengerName || '';
//                       const type = p.type || p.passengerType || 'adult';
//                       const docNum = p.documentNumber || p.documentId || '';
//                       const phone = p.phone || p.passengerPhone || '';
//                       return (
//                         <div key={i} className="flex flex-col gap-2 p-4 bg-white/5 border border-white/10 rounded-2xl hover:border-primary/20 transition-all">
//                           <div className="flex justify-between items-center">
//                             <span className="font-mono text-[9px] text-primary/40 bg-black/60 px-3 py-1 rounded-lg border border-white/5">{getTicketId(i)}</span>
//                             <span className="font-black text-sm text-white/90 italic">{name}</span>
//                             <Badge variant="outline" className="text-[8px] font-black uppercase tracking-widest bg-black/40 border-white/10 text-muted-foreground">
//                               {type === 'adult' ? 'بالغ' : type === 'minor' ? 'قاصر' : 'رضيع'}
//                             </Badge>
//                           </div>
//                           {(docNum || phone) && (
//                             <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5">
//                               {docNum && (
//                                 <div className="flex items-center gap-1.5">
//                                   <CreditCard className="h-3 w-3 text-primary/50" />
//                                   <span className="text-[10px] font-mono text-white/60 tracking-wider">{docNum}</span>
//                                 </div>
//                               )}
//                               {phone && (
//                                 <a href={`tel:${phone}`} className="flex items-center gap-1.5 hover:text-primary transition-colors">
//                                   <Phone className="h-3 w-3 text-emerald-500/60" />
//                                   <span className="text-[10px] font-mono text-white/60 ltr">{phone}</span>
//                                 </a>
//                               )}
//                             </div>
//                           )}
//                         </div>
//                       )
//                     }
//                     )}
//                   </div>
//                 </div>

//                 {/* [SCR-ABF]: بيانات الوكيل لو الحجز جاي من وكيل */}
//                 {booking.bookedByAgent && booking.agentName && (
//                   <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-4 space-y-2">
//                     <h4 className="text-[9px] font-black flex items-center gap-2 text-amber-400 uppercase tracking-[0.2em]">
//                       <Briefcase className="h-3.5 w-3.5" /> طلب من وكيل
//                     </h4>
//                     <div className="flex justify-between items-center">
//                       <span className="text-[10px] text-muted-foreground">اسم الوكيل</span>
//                       <span className="text-sm font-black text-white">{booking.agentName}</span>
//                     </div>
//                     <div className="flex justify-between items-center">
//                       <span className="text-[10px] text-muted-foreground">العمولة المطلوبة</span>
//                       <span className="text-sm font-black text-amber-400">{booking.agentFee || 0} {booking.currency}</span>
//                     </div>
//                   </div>
//                 )}
//               </AccordionContent>
//             </AccordionItem>
//           </Accordion>
//         </CardContent>

//         {booking.status === 'Pending-Payment-Verification' && (
//           <CardFooter className="bg-blue-500/5 p-8 flex flex-col gap-6 border-t border-blue-500/20">
//             <div className="w-full flex flex-col items-center gap-2 py-6 bg-blue-500/10 border-2 border-dashed border-blue-500/30 rounded-[2.5rem] animate-in zoom-in shadow-2xl relative overflow-hidden">
//               <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.4em] flex items-center gap-2">
//                 <FileDigit className="h-4 w-4" /> السند الرقمي للمطابقة
//               </span>
//               <span className="text-4xl font-black font-mono text-blue-400 tracking-[0.2em] drop-shadow-[0_0_15px_rgba(59,130,246,0.5)]">
//                 {booking.depositVoucherId || '---'}
//               </span>
//             </div>
//             <Button
//               className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white gap-4 font-black text-xl rounded-3xl shadow-[0_20px_50px_rgba(37,99,235,0.4)] transition-all active:scale-95"
//               onClick={() => { triggerHaptic('success'); verifyBookingReceipt(booking); }}
//               disabled={isThisProcessing}
//             >
//               {isThisProcessing ? <Loader2 className="h-7 w-7 animate-spin" /> : <><ShieldCheck className="h-7 w-7" /> ختم ومصادقة الاستلام ✅</>}
//             </Button>
//           </CardFooter>
//         )}

//         {booking.status === 'Pending-Carrier-Confirmation' && (
//           <CardFooter className="bg-black/40 p-6 flex gap-4 border-t border-white/5 backdrop-blur-3xl">
//             <Button className="flex-1 h-14 bg-green-600 hover:bg-green-700 text-white font-black text-lg rounded-2xl shadow-[0_10px_30px_rgba(22,163,74,0.3)] transition-all" onClick={handleAccept} disabled={loading}>
//               {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : <><CheckCircle2 className="h-6 w-6 ml-2" /> قبول المهمة</>}
//             </Button>
//             <Button variant="outline" className="flex-1 h-14 border-red-500/20 text-red-500 font-black text-lg rounded-2xl bg-red-500/5 hover:bg-red-500" disabled={loading} onClick={handleReject}>
//               <XCircle className="h-6 w-6 ml-2" /> رفض
//             </Button>
//           </CardFooter>
//         )}
//       </Card>

//       <ChatDialog isOpen={isChatOpen} onOpenChange={setIsChatOpen}
//         bookingId={booking.id} otherPartyId={booking.userId} otherPartyName={displayName || 'المسافر'} chatType='private' />

//       <ChatDialog isOpen={isGroupChatOpen} onOpenChange={setIsGroupChatOpen}
//         trip={{ id: booking.tripId } as any} chatType='group' />
//     </>
//   );
// }


'use client';
import { useState } from 'react';
import type { Booking, UserProfile } from '@/lib/data';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Ticket, User, Loader2, CheckCircle2, XCircle, MessageSquare,
  Users, Zap, FileDigit, ShieldCheck, Briefcase, Phone, CreditCard
} from 'lucide-react';
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger
} from '@/components/ui/accordion';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ChatDialog } from '@/components/chat/chat-dialog';
import { useFirestore, useUser, useDoc, useMemoFirebase } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { cn, triggerHaptic } from '@/lib/utils';
import { useTripActions } from '@/hooks/use-trip-actions';
import { doc, updateDoc, serverTimestamp, setDoc, arrayUnion } from 'firebase/firestore';

interface BookingActionCardProps {
  booking: Booking;
  onReject: (bookingId: string) => Promise<void>;
}

/**
 * @component BookingActionCard
 * @description THE RECONSTRUCTED CARRIER ACTION CARD (V20.0 - LUXURY EDITION)
 * [SCR-061]: Injected "Deposit Voucher Verification" hub.
 * [SCR-066]: Visual harmonization with high-contrast luxury theme.
 */
export function BookingActionCard({ booking, onReject }: BookingActionCardProps) {
  const [loading, setLoading] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isGroupChatOpen, setIsGroupChatOpen] = useState(false);
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const { verifyBookingReceipt, isProcessing } = useTripActions();

  const travelerRef = useMemoFirebase(() => {
    if (!firestore || !booking.userId) return null;
    return doc(firestore, 'users', booking.userId);
  }, [firestore, booking.userId]);

  const { data: travelerProfile, isLoading: isLoadingTraveler } = useDoc<UserProfile>(travelerRef);

  const isGhost = !travelerProfile || travelerProfile.isDeactivated;
  const travelerProfileName = [travelerProfile?.firstName, travelerProfile?.lastName].filter(Boolean).join(' ').trim()
    || travelerProfile?.fullName
    || travelerProfile?.displayName;
  const displayName = isGhost
    ? booking.passengersDetails?.[0]?.name || 'مسافر (غير معرف)'
    : travelerProfileName || booking.passengersDetails?.[0]?.name || 'مسافر';

  const getTicketId = (index: number) => `#${booking.id.slice(-4).toUpperCase()}-${index + 1}`;
  const depositAmount = (booking.totalPrice * 0.10).toFixed(2); // Example logic
  const remainingAmount = (booking.totalPrice - parseFloat(depositAmount)).toFixed(2);

  const handleAccept = async () => {
    if (!firestore || !user) return;
    setLoading(true);
    triggerHaptic('success');
    try {
      const bookingRef = doc(firestore, 'bookings', booking.id);
      await updateDoc(bookingRef, {
        status: 'Pending-Payment',
        updatedAt: serverTimestamp(),
      });

      // [SCR-ABF]: تخصيم كرسي من رحلة الناقل لما يوافق
      if (booking.tripId) {
        const { increment: fsIncrement } = await import('firebase/firestore');
        await updateDoc(doc(firestore, 'trips', booking.tripId), {
          availableSeats: fsIncrement(-booking.seats),
          updatedAt: serverTimestamp(),
        });
      }

      const groupChatRef = doc(firestore, 'chats', booking.tripId);
      await setDoc(groupChatRef, {
        id: booking.tripId,
        isGroupChat: true,
        tripId: booking.tripId,
        participants: arrayUnion(user.uid, booking.userId),
        isClosed: false,
        lastMessage: `انضم ${displayName} للرحلة`,
        lastMessageSenderId: 'system',
        lastMessageTimestamp: serverTimestamp(),
      }, { merge: true });

      // [SCR-ABF]: إشعار للوكيل إن الناقل وافق
      if (booking.bookedByAgent && booking.agentId) {
        const { collection: fsCollection, addDoc: fsAddDoc } = await import('firebase/firestore');
        await fsAddDoc(fsCollection(doc(firestore, 'users', booking.agentId), 'notifications'), {
          userId: booking.agentId,
          title: 'وافق الناقل على حجزك ✅',
          message: `تمَّ قبول حجز ${booking.seats} مقعد — الرحلة في حالة انتظار الدفع من المسافر`,
          type: 'carrier_accepted_agent_booking',
          bookingId: booking.id,
          tripId: booking.tripId,
          isRead: false,
          link: `/${booking.tripId}`,
          createdAt: serverTimestamp(),
        });
      }

      toast({ title: 'تم قبول الحجز بنجاح ✅' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'خطأ في العملية', description: error?.message });
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    triggerHaptic('heavy');
    setLoading(true);
    await onReject(booking.id);
    setLoading(false);
  };

  const isThisProcessing = isProcessing === `verify-${booking.id}`;

  return (
    <>
      <Card className={cn(
        "overflow-hidden border-2 transition-all duration-500 rounded-[2.5rem] bg-card/40 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.6)] relative group",
        booking.status === 'Pending-Payment-Verification' ? "border-blue-500/40" : "border-primary/10 hover:border-primary/40"
      )}>
        <div className={cn(
          "absolute top-0 right-0 w-1.5 h-full transition-all duration-700",
          booking.status === 'Pending-Payment-Verification' ? "bg-blue-500 animate-pulse" : "bg-primary/40 group-hover:bg-primary"
        )} />

        <CardHeader className="p-6 pb-4">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-4">
              {isLoadingTraveler ? (
                <Skeleton className="h-16 w-16 rounded-full bg-white/5" />
              ) : (
                <div className="relative">
                  <Avatar className="h-16 w-16 border-2 border-background shadow-2xl ring-1 ring-white/10">
                    <AvatarImage src={travelerProfile?.photoURL || ""} alt="User Avatar" />
                    <AvatarFallback className="bg-primary/10 text-primary font-black italic">{displayName?.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="absolute -bottom-1 -right-1 bg-background p-1.5 rounded-full border border-primary/20 shadow-lg">
                    <User className="h-3 w-3 text-primary" />
                  </div>
                </div>
              )}
              <div className="flex flex-col">
                <span className={cn("font-black text-xl tracking-tighter italic uppercase text-white", isGhost && "text-muted-foreground")}>
                  {displayName}
                </span>
                <div className="flex items-center gap-2 mt-1.5">
                  <Badge className="bg-white/5 text-white border-white/10 font-black text-[9px] px-2 h-5 tracking-tighter">{booking.seats} مقاعد</Badge>
                  <span className="text-[8px] font-black text-muted-foreground uppercase tracking-widest opacity-40">#REQ-{booking.id.slice(-4).toUpperCase()}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" size="icon" className="h-11 w-11 rounded-2xl border-white/10 bg-white/5 hover:bg-primary hover:text-black transition-all"
                onClick={() => !isGhost && setIsChatOpen(true)} disabled={isGhost || isLoadingTraveler}>
                <MessageSquare className="h-5 w-5" />
              </Button>
              <Button variant="outline" size="icon" className="h-11 w-11 rounded-2xl border-blue-500/20 bg-blue-500/5 hover:bg-blue-500 hover:text-white transition-all"
                onClick={() => setIsGroupChatOpen(true)}>
                <Users className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="details" className="border-b-0">
              <AccordionTrigger className="px-6 py-4 text-[9px] font-black uppercase tracking-[0.3em] text-primary/60 hover:no-underline bg-white/5 transition-colors group-hover:text-primary">
                <div className="flex items-center gap-2">
                  <Zap className="h-3.5 w-3.5" /><span>مصفوفة البيانات والمالية</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-6 py-6 space-y-6 animate-in slide-in-from-top-2 duration-500">
                <div className="grid grid-cols-3 gap-3 text-center bg-black/60 p-5 rounded-[2rem] border border-white/5 shadow-2xl relative overflow-hidden">
                  <div className="space-y-1">
                    <p className="text-[8px] font-black text-muted-foreground uppercase tracking-tighter">الإجمالي</p>
                    <p className="font-black text-base text-white tracking-tighter">{booking.totalPrice} {booking.currency}</p>
                  </div>
                  <div className="space-y-1 border-r border-l border-white/10">
                    <p className="text-[8px] font-black text-emerald-500 uppercase tracking-tighter">المدفوع</p>
                    <p className="font-black text-base text-emerald-500 tracking-tighter">{depositAmount}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[8px] font-black text-orange-500 uppercase tracking-tighter">التحصيل</p>
                    <p className="font-black text-base text-orange-500 tracking-tighter">{remainingAmount}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-[10px] font-black flex items-center gap-2 text-primary/80 uppercase tracking-[0.2em]">
                    <Ticket className="h-3.5 w-3.5" /> سجل المهمة المعتمد
                  </h4>
                  <div className="grid gap-2">
                    {booking.passengersDetails?.map((p: any, i) => {
                      const name = p.name || p.passengerName || '';
                      const type = p.type || p.passengerType || 'adult';
                      const docNum = p.documentNumber || p.documentId || '';
                      const phone = p.phone || p.passengerPhone || '';
                      const nationality = p.nationality || '';
                      return (
                        <div key={i} className="flex flex-col gap-2 p-4 bg-white/5 border border-white/10 rounded-2xl hover:border-primary/20 transition-all">
                          {/* اسم + نوع + رقم التذكرة */}
                          <div className="flex justify-between items-center">
                            <span className="font-mono text-[9px] text-primary/40 bg-black/60 px-3 py-1 rounded-lg border border-white/5">{getTicketId(i)}</span>
                            <span className="font-black text-sm text-white/90 italic">{name}</span>
                            <Badge variant="outline" className="text-[8px] font-black uppercase tracking-widest bg-black/40 border-white/10 text-muted-foreground">
                              {type === 'adult' ? 'بالغ' : type === 'minor' ? 'قاصر' : 'رضيع'}
                            </Badge>
                          </div>
                          {/* بيانات الوثيقة والتواصل */}
                          {(docNum || phone || nationality) && (
                            <div className="grid grid-cols-1 gap-1.5 pt-2 border-t border-white/5">
                              {nationality && (
                                <div className="flex items-center justify-between">
                                  <span className="text-[9px] text-muted-foreground">الجنسية</span>
                                  <span className="text-[11px] font-bold text-white/70">{nationality}</span>
                                </div>
                              )}
                              {docNum && (
                                <div className="flex items-center justify-between">
                                  <span className="text-[9px] text-muted-foreground flex items-center gap-1"><CreditCard className="h-3 w-3" /> رقم الوثيقة</span>
                                  <span className="text-[11px] font-mono text-primary/80 tracking-wider">{docNum}</span>
                                </div>
                              )}
                              {phone && (
                                <div className="flex items-center justify-between">
                                  <span className="text-[9px] text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3 text-emerald-500/60" /> الهاتف</span>
                                  <a href={`tel:${phone}`} className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 transition-colors" dir="ltr">{phone}</a>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* [SCR-ABF]: بيانات الوكيل لو الحجز جاي من وكيل */}
                {booking.bookedByAgent && booking.agentName && (
                  <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-4 space-y-2">
                    <h4 className="text-[9px] font-black flex items-center gap-2 text-amber-400 uppercase tracking-[0.2em]">
                      <Briefcase className="h-3.5 w-3.5" /> طلب من وكيل
                    </h4>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-muted-foreground">اسم الوكيل</span>
                      <span className="text-sm font-black text-white">{booking.agentName}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-muted-foreground">العمولة المطلوبة</span>
                      <span className="text-sm font-black text-amber-400">{booking.agentFee || 0} {booking.currency}</span>
                    </div>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>

        {booking.status === 'Pending-Payment-Verification' && (
          <CardFooter className="bg-blue-500/5 p-8 flex flex-col gap-6 border-t border-blue-500/20">
            <div className="w-full flex flex-col items-center gap-2 py-6 bg-blue-500/10 border-2 border-dashed border-blue-500/30 rounded-[2.5rem] animate-in zoom-in shadow-2xl relative overflow-hidden">
              <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.4em] flex items-center gap-2">
                <FileDigit className="h-4 w-4" /> السند الرقمي للمطابقة
              </span>
              <span className="text-4xl font-black font-mono text-blue-400 tracking-[0.2em] drop-shadow-[0_0_15px_rgba(59,130,246,0.5)]">
                {booking.depositVoucherId || '---'}
              </span>
            </div>
            <Button
              className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white gap-4 font-black text-xl rounded-3xl shadow-[0_20px_50px_rgba(37,99,235,0.4)] transition-all active:scale-95"
              onClick={() => { triggerHaptic('success'); verifyBookingReceipt(booking); }}
              disabled={isThisProcessing}
            >
              {isThisProcessing ? <Loader2 className="h-7 w-7 animate-spin" /> : <><ShieldCheck className="h-7 w-7" /> ختم ومصادقة الاستلام ✅</>}
            </Button>
          </CardFooter>
        )}

        {booking.status === 'Pending-Carrier-Confirmation' && (
          <CardFooter className="bg-black/40 p-6 flex gap-4 border-t border-white/5 backdrop-blur-3xl">
            <Button className="flex-1 h-14 bg-green-600 hover:bg-green-700 text-white font-black text-lg rounded-2xl shadow-[0_10px_30px_rgba(22,163,74,0.3)] transition-all" onClick={handleAccept} disabled={loading}>
              {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : <><CheckCircle2 className="h-6 w-6 ml-2" /> قبول المهمة</>}
            </Button>
            <Button variant="outline" className="flex-1 h-14 border-red-500/20 text-red-500 font-black text-lg rounded-2xl bg-red-500/5 hover:bg-red-500" disabled={loading} onClick={handleReject}>
              <XCircle className="h-6 w-6 ml-2" /> رفض
            </Button>
          </CardFooter>
        )}
      </Card>

      <ChatDialog isOpen={isChatOpen} onOpenChange={setIsChatOpen}
        bookingId={booking.id} otherPartyId={booking.userId} otherPartyName={displayName || 'المسافر'} chatType='private' />

      <ChatDialog isOpen={isGroupChatOpen} onOpenChange={setIsGroupChatOpen}
        trip={{ id: booking.tripId } as any} chatType='group' />
    </>
  );
}