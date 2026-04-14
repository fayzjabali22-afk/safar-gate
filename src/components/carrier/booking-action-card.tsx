'use client';
import { useState } from 'react';
import type { Booking, UserProfile } from '@/lib/data';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Phone, MessageCircle, Users, Ticket, User, Loader2,
  CheckCircle2, XCircle, Ghost, Ban, AlertTriangle, MessageSquare,
  Banknote, FileDigit, ShieldCheck, Zap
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
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { doc, updateDoc, serverTimestamp, collection, addDoc, setDoc, arrayUnion } from 'firebase/firestore';

interface BookingActionCardProps {
  booking: Booking;
  onReject: (bookingId: string) => Promise<void>;
}

/**
 * @component BookingActionCard
 * @description THE RECONSTRUCTED CARRIER ACTION CARD (V20.0 - LUXURY EDITION)
 * [SCR-066]: Visual harmonization with high-contrast luxury theme.
 */
export function BookingActionCard({ booking, onReject }: BookingActionCardProps) {
  const [loading, setLoading] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isGroupChatOpen, setIsGroupChatOpen] = useState(false);
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [reasonTouched, setReasonTouched] = useState(false);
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
  const displayName = isGhost
    ? booking.passengersDetails?.[0]?.name || 'مسافر (غير معرف)'
    : travelerProfile?.firstName;

  const getTicketId = (index: number) => `#${booking.id.slice(-4).toUpperCase()}-${index + 1}`;
  const depositAmount = (booking.totalPrice * 0.10).toFixed(2);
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
      <Card className="overflow-hidden border-2 border-primary/10 bg-card/40 backdrop-blur-xl shadow-2xl rounded-[2.5rem] relative group">
        {/* Status Line */}
        <div className={cn(
            "absolute top-0 right-0 w-1.5 h-full transition-colors duration-500",
            booking.status === 'Pending-Payment-Verification' ? "bg-blue-500 animate-pulse" : "bg-primary"
        )} />

        <CardHeader className="p-6 pb-2">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-4">
              {isLoadingTraveler ? (
                <Skeleton className="h-14 w-14 rounded-full bg-primary/5" />
              ) : (
                <div className="relative">
                    <Avatar className="h-14 w-14 border-2 border-background shadow-lg">
                        <AvatarImage src={travelerProfile?.photoURL || ""} alt="User Avatar" />
                        <AvatarFallback className="bg-primary/10 text-primary font-black">{displayName?.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="absolute -bottom-1 -right-1 bg-background p-1 rounded-full border border-primary/20">
                        <User className="h-3 w-3 text-primary" />
                    </div>
                </div>
              )}
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className={cn("font-black text-lg tracking-tighter italic", isGhost && "text-muted-foreground")}>
                    {displayName}
                  </span>
                  {isGhost && (
                    <Badge variant="outline" className="px-2 py-0 h-5 text-[8px] bg-white/5 text-slate-500 border-white/10 gap-1 uppercase font-black">
                      <Ghost className="h-2.5 w-2.5" /><span>DELETED</span>
                    </Badge>
                  )}
                </div>
                {!isLoadingTraveler && travelerProfile?.phoneNumber && !isGhost && (
                  <span className="text-[10px] font-mono text-muted-foreground ltr tracking-widest">{travelerProfile.phoneNumber}</span>
                )}
                <Badge className="w-fit h-5 px-2 text-[9px] mt-1 font-black bg-primary/5 text-primary border-primary/10">{booking.seats} مقاعد</Badge>
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" size="icon" className="h-10 w-10 rounded-2xl border-primary/20 bg-primary/5 hover:bg-primary hover:text-black transition-all"
                onClick={() => !isGhost && setIsChatOpen(true)} disabled={isGhost || isLoadingTraveler}>
                <MessageCircle className="h-5 w-5" />
              </Button>
              <Button variant="outline" size="icon" className="h-10 w-10 rounded-2xl border-blue-500/20 bg-blue-500/5 hover:bg-blue-500 hover:text-white transition-all"
                onClick={() => setIsGroupChatOpen(true)}>
                <Users className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="details" className="border-b-0">
              <AccordionTrigger className="px-6 py-3 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground hover:no-underline bg-white/5">
                <div className="flex items-center gap-2">
                  <Zap className="h-3.5 w-3.5 text-primary" /><span>بيانات الركاب والمالية</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-6 py-6 space-y-6 animate-in slide-in-from-top-2">
                <div className="grid grid-cols-3 gap-3 text-center bg-black/40 p-4 rounded-[1.5rem] border border-white/5 shadow-inner">
                  <div className="space-y-1">
                      <p className="text-[8px] font-black text-muted-foreground uppercase">الإجمالي</p>
                      <p className="font-black text-sm">{booking.totalPrice} {booking.currency}</p>
                  </div>
                  <div className="space-y-1 border-r border-l border-white/5">
                      <p className="text-[8px] font-black text-emerald-500 uppercase tracking-tighter">تم دفعه</p>
                      <p className="font-black text-sm text-emerald-500">{depositAmount}</p>
                  </div>
                  <div className="space-y-1">
                      <p className="text-[8px] font-black text-orange-500 uppercase tracking-tighter">التحصيل (كاش)</p>
                      <p className="font-black text-sm text-orange-500">{remainingAmount}</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <h4 className="text-[10px] font-black flex items-center gap-2 text-primary uppercase tracking-widest">
                    <Ticket className="h-3 w-3" /> سجل التذاكر الصادرة
                  </h4>
                  <div className="space-y-2">
                    {booking.passengersDetails?.map((p, i) => (
                      <div key={i} className="flex justify-between items-center p-3 bg-white/5 border border-white/10 rounded-xl">
                        <div className="flex items-center gap-3">
                            <span className="font-mono text-[9px] text-muted-foreground bg-black px-2 py-0.5 rounded">{getTicketId(i)}</span>
                            <span className="font-bold text-sm">{p.name}</span>
                        </div>
                        <Badge variant="outline" className="text-[8px] font-black uppercase tracking-tighter opacity-60 border-white/10">{p.type}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>

        {booking.status === 'Pending-Carrier-Confirmation' && (
          <CardFooter className="bg-black/20 p-4 flex gap-3 border-t border-white/5">
            <Button className="flex-1 h-12 bg-green-600 hover:bg-green-700 text-white font-black rounded-2xl shadow-xl" onClick={handleAccept} disabled={loading}>
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <><CheckCircle2 className="h-5 w-5 ml-2" /> قبول الحجز</>}
            </Button>
            <Button variant="outline" className="flex-1 h-12 border-red-500/30 text-red-500 font-black rounded-2xl bg-red-500/5" disabled={loading} onClick={handleReject}>
              <XCircle className="h-5 w-5 ml-2" /> رفض
            </Button>
          </CardFooter>
        )}

        {booking.status === 'Pending-Payment-Verification' && (
          <CardFooter className="bg-blue-500/5 p-6 flex flex-col gap-4 border-t border-blue-500/20">
            <div className="w-full flex flex-col items-center gap-1 py-4 bg-blue-500/10 border-2 border-dashed border-blue-500/30 rounded-[2rem] animate-in zoom-in shadow-inner relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent pointer-events-none" />
                <span className="text-[9px] font-black text-blue-400 uppercase tracking-[0.3em] flex items-center gap-2">
                    <FileDigit className="h-4 w-4" /> برهان السند الموحد للمطابقة
                </span>
                <span className="text-2xl font-black font-mono text-blue-400 tracking-widest drop-shadow-md">
                    {booking.depositVoucherId || '---'}
                </span>
            </div>
            <Button 
              className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white gap-3 font-black text-lg rounded-3xl shadow-[0_15px_40px_rgba(37,99,235,0.3)] transition-all active:scale-95" 
              onClick={() => { triggerHaptic('success'); verifyBookingReceipt(booking); }}
              disabled={isThisProcessing}
            >
              {isThisProcessing ? <Loader2 className="h-6 w-6 animate-spin" /> : <><ShieldCheck className="h-6 w-6" /> ختم ومصادقة الاستلام ✅</>}
            </Button>
          </CardFooter>
        )}

        {(booking.status === 'Confirmed' || booking.status === 'Pending-Payment') && (
          <CardFooter className="bg-black/20 p-4 flex flex-col gap-3 border-t border-white/5">
            <div className="flex items-center justify-between w-full px-2">
                <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                    <ShieldCheck className="h-3 w-3 text-emerald-500" /> الحالة: {booking.status === 'Confirmed' ? 'مؤكدة' : 'بانتظار الدفع'}
                </span>
                <span className="text-[9px] font-black text-primary italic">#SECURE_OPS</span>
            </div>
            <Button variant="destructive" size="sm" className="w-full h-12 rounded-2xl gap-2 font-black shadow-lg bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive hover:text-white transition-all"
              disabled={loading} onClick={() => setIsCancelDialogOpen(true)}>
              <Ban className="h-4 w-4" /> إلغاء حجز الراكب 🚫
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
