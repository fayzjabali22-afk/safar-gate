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
  Banknote, FileDigit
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
import { cn } from '@/lib/utils';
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
 * @description THE REINFORCED OPS CARD (STERILIZED - V4.5 - SCR-061)
 * [SCR-061]: Displayed 'depositVoucherId' for Carrier matching logic.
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

      if (booking.userId) {
        await addDoc(collection(firestore, 'notifications'), {
          userId: booking.userId,
          title: 'وافق الناقل على حجزك! 🎉',
          message: 'يرجى إتمام عملية دفع العربون لتأكيد حجزك.',
          type: 'booking_accepted',
          isRead: false,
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
    setLoading(true);
    await onReject(booking.id);
    setLoading(false);
  };

  const handleCarrierCancelBooking = async () => {
    setReasonTouched(true);
    if (cancelReason.trim() === '') return;
    if (!firestore) return;

    setLoading(true);
    try {
      const bookingRef = doc(firestore, 'bookings', booking.id);
      await updateDoc(bookingRef, {
        status: 'Cancelled',
        cancelledBy: 'carrier',
        cancellationReason: cancelReason.trim(),
        cancelledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (booking.userId) {
        await addDoc(collection(firestore, 'notifications'), {
          userId: booking.userId,
          title: 'تم إلغاء حجزك 🚫',
          message: `قام الناقل بإلغاء حجزك. السبب: ${cancelReason.trim()}`,
          type: 'trip_update',
          isRead: false,
          createdAt: serverTimestamp(),
        });
      }

      toast({ title: 'تم إلغاء الراكب وإبلاغه بالسبب ✅' });
      setIsCancelDialogOpen(false);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'فشل إلغاء الحجز' });
    } finally {
      setLoading(false);
    }
  };

  const isThisProcessing = isProcessing === `verify-${booking.id}`;

  return (
    <>
      <Card className="overflow-hidden border-l-4 border-l-primary shadow-sm rounded-2xl">
        <CardHeader className="p-4 pb-2">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              {isLoadingTraveler ? (
                <Skeleton className="h-10 w-10 rounded-full" />
              ) : (
                <Avatar className="h-10 w-10 border">
                  <AvatarImage src={travelerProfile?.photoURL || ""} alt="User Avatar" />
                  <AvatarFallback><User className="h-5 w-5 text-muted-foreground" /></AvatarFallback>
                </Avatar>
              )}
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className={cn("font-bold text-sm", isGhost && "text-muted-foreground")}>
                    {displayName}
                  </span>
                  {isGhost && (
                    <Badge variant="outline" className="px-1.5 py-0 h-5 text-[10px] bg-slate-100 text-slate-500 gap-1">
                      <Ghost className="h-3 w-3" /><span>محذوف</span>
                    </Badge>
                  )}
                </div>
                {!isLoadingTraveler && travelerProfile?.phoneNumber && !isGhost && (
                  <span className="text-xs text-muted-foreground ltr">{travelerProfile.phoneNumber}</span>
                )}
                <span className="text-xs text-muted-foreground">{booking.seats} مقاعد</span>
              </div>
            </div>

            <div className="flex gap-1">
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full"
                onClick={() => !isGhost && setIsChatOpen(true)} disabled={isGhost || isLoadingTraveler} title="دردشة خاصة">
                <MessageCircle className={cn("h-4 w-4", isGhost ? "text-muted-foreground" : "text-primary")} />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full"
                onClick={() => setIsGroupChatOpen(true)} title="دردشة الرحلة الجماعية">
                <Users className="h-4 w-4 text-blue-500" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="details" className="border-b-0">
              <AccordionTrigger className="px-4 py-2 text-sm text-muted-foreground hover:no-underline bg-muted/10">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" /><span>ملخص الركاب والمالية</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 py-4 space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center text-xs bg-muted/30 p-2 rounded-lg border">
                  <div><p className="text-muted-foreground">الإجمالي</p><p className="font-bold">{booking.totalPrice}</p></div>
                  <div className="border-r border-l"><p className="text-muted-foreground">العربون</p><p className="font-bold text-green-600">{depositAmount}</p></div>
                  <div><p className="text-muted-foreground">المتبقي</p><p className="font-bold text-red-500">{remainingAmount}</p></div>
                </div>
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold flex items-center gap-1 text-primary">
                    <Ticket className="h-3 w-3" /> التذاكر
                  </h4>
                  <div className="border rounded-md divide-y">
                    {booking.passengersDetails?.map((p, i) => (
                      <div key={i} className="flex justify-between items-center p-2 text-sm">
                        <Badge variant="outline" className="font-mono text-[10px]">{getTicketId(i)}</Badge>
                        <span className="font-medium">{p.name}</span>
                        <span className="text-xs text-muted-foreground">{p.type}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>

        {booking.status === 'Pending-Carrier-Confirmation' && (
          <CardFooter className="bg-gray-50 p-3 flex gap-2">
            <Button className="flex-1 bg-green-600 hover:bg-green-700 text-white" onClick={handleAccept} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><CheckCircle2 className="w-4 h-4 ml-2" /> قبول</>}
            </Button>
            <Button variant="outline" className="flex-1 border-red-200 text-red-700" disabled={loading} onClick={handleReject}>
              <XCircle className="w-4 h-4 ml-2" /> رفض
            </Button>
          </CardFooter>
        )}

        {booking.status === 'Pending-Payment-Verification' && (
          <CardFooter className="bg-blue-500/5 p-4 flex flex-col gap-3">
            <div className="w-full flex flex-col items-center gap-1 py-2 bg-blue-500/10 border border-dashed border-blue-300 rounded-xl animate-in zoom-in">
                <span className="text-[9px] font-black text-blue-500 uppercase tracking-widest flex items-center gap-1">
                    <FileDigit className="h-3 w-3" /> رقم سند الراكب للمطابقة
                </span>
                <span className="text-lg font-black font-mono text-blue-700">
                    {booking.depositVoucherId || '---'}
                </span>
            </div>
            <Button 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white gap-2 font-black shadow-lg" 
              onClick={() => verifyBookingReceipt(booking)}
              disabled={isThisProcessing}
            >
              {isThisProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <><CheckCircle2 className="h-4 w-4" /> تأكيد استلام السند ✅</>}
            </Button>
          </CardFooter>
        )}

        {(booking.status === 'Confirmed' || booking.status === 'Pending-Payment') && (
          <CardFooter className="bg-gray-50 p-2 flex flex-col gap-2">
            <Button variant="outline" size="sm" className="w-full gap-2 border-blue-200 text-blue-700 hover:bg-blue-50"
              onClick={() => setIsGroupChatOpen(true)}>
              <MessageSquare className="h-4 w-4" /> دردشة الرحلة الجماعية
            </Button>
            <Button variant="destructive" size="sm" className="w-full gap-2 font-bold"
              disabled={loading} onClick={() => setIsCancelDialogOpen(true)}>
              <Ban className="h-4 w-4" /> إلغاء حجز الراكب 🚫
            </Button>
          </CardFooter>
        )}
      </Card>

      <AlertDialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
        <AlertDialogContent className="sm:max-w-[450px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" /> إلغاء حجز الراكب
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4 pt-2">
                <p className="text-sm text-foreground font-medium">
                  أنت على وشك إلغاء حجز <strong>{displayName}</strong>. سيتم إبلاغ المسافر فوراً.
                </p>
                <div className="space-y-2">
                  <Label htmlFor="cancel-reason" className="text-sm font-semibold text-foreground">
                    سبب الإلغاء <span className="text-destructive">*</span>
                  </Label>
                  <Textarea
                    id="cancel-reason"
                    placeholder="مثال: تعطل المركبة، ظرف طارئ..."
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    onBlur={() => setReasonTouched(true)}
                    disabled={loading}
                    className={cn("bg-background resize-none min-h-[90px]", reasonTouched && cancelReason.trim() === "" && "border-destructive")}
                  />
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>تراجع</AlertDialogCancel>
            <AlertDialogAction onClick={handleCarrierCancelBooking} disabled={loading}
              className="bg-destructive text-white">
              تأكيد الإلغاء
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {isChatOpen && (
        <ChatDialog isOpen={isChatOpen} onOpenChange={setIsChatOpen}
          bookingId={booking.id} otherPartyId={booking.userId} otherPartyName={displayName || 'المسافر'} chatType='private' />
      )}

      {isGroupChatOpen && (
        <ChatDialog isOpen={isGroupChatOpen} onOpenChange={setIsGroupChatOpen}
          trip={{ id: booking.tripId } as any} chatType='group' />
      )}
    </>
  );
}
