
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
import { doc, updateDoc, serverTimestamp, collection, addDoc, setDoc, arrayUnion, increment } from 'firebase/firestore';
import { useTranslations } from 'next-intl';

interface BookingActionCardProps {
  booking: Booking;
  onReject: (bookingId: string) => Promise<void>;
}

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
  const { cancelTrip } = useTripActions();
  const t = useTranslations('chat');
  const tc = useTranslations('bookingCard');

  // ✅ جيب بيانات المسافر تلقائياً من Firestore
  const travelerRef = useMemoFirebase(() => {
    if (!firestore || !booking.userId) return null;
    return doc(firestore, 'users', booking.userId);
  }, [firestore, booking.userId]);

  const { data: travelerProfile, isLoading: isLoadingTraveler } = useDoc<UserProfile>(travelerRef);

  const isGhost = !travelerProfile || travelerProfile.isDeactivated;
  const displayName = isGhost
    ? booking.passengersDetails?.[0]?.name || tc('unknownTraveler')
    : travelerProfile?.firstName;

  const getTicketId = (index: number) => `#${booking.id.slice(-4).toUpperCase()}-${index + 1}`;
  const depositAmount = (booking.totalPrice * 0.10).toFixed(2);
  const remainingAmount = (booking.totalPrice - parseFloat(depositAmount)).toFixed(2);


  const handleAccept = async () => {
    if (!firestore || !user) return;
    setLoading(true);
    try {
      const bookingRef = doc(firestore, 'bookings', booking.id);

      // ✅ status واحدة بس — Pending-Payment
      await updateDoc(bookingRef, {
        status: 'Pending-Payment',
        // status: 'Pending-Carrier-Confirmation',
        updatedAt: serverTimestamp(),
      });



      // ✅ Group Chat
      const groupChatRef = doc(firestore, 'chats', booking.tripId);
      await setDoc(groupChatRef, {
        id: booking.tripId,
        isGroupChat: true,
        tripId: booking.tripId,
        participants: arrayUnion(user.uid, booking.userId),
        isClosed: false,
        lastMessage: `${t('added')} ${displayName} ${t('toGroup')}`,
        lastMessageSenderId: 'system',
        lastMessageTimestamp: serverTimestamp(),
      }, { merge: true });

      // ✅ إشعار للمسافر
      if (booking.userId) {
        await addDoc(collection(firestore, 'notifications'), {
          userId: booking.userId,
          title: tc('notifAcceptTitle'),
          message: tc('notifAcceptMsg'),
          type: 'booking_accepted',
          isRead: false,
          createdAt: serverTimestamp(),
        });
      }

      toast({ title: tc('acceptSuccess') });
    } catch (error: any) {
      toast({ variant: 'destructive', title: tc('acceptError'), description: error?.message });
    } finally {
      setLoading(false);
    }
  };
  const handleReject = async () => {
    setLoading(true);
    await onReject(booking.id);
    setLoading(false);
  };

  const handleOpenCancelDialog = () => {
    setCancelReason('');
    setReasonTouched(false);
    setIsCancelDialogOpen(true);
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
          title: tc('notifCancelTitle'),
          message: tc('notifCancelMsg').replace('{reason}', cancelReason.trim()),
          type: 'trip_update',
          isRead: false,
          createdAt: serverTimestamp(),
        });
      }

      toast({ title: tc('cancelSuccess') });
      setIsCancelDialogOpen(false);
    } catch (error: any) {
      toast({ variant: 'destructive', title: tc('cancelFail') });
    } finally {
      setLoading(false);
    }
  };

  const isReasonEmpty = cancelReason.trim() === '';
  const showReasonError = reasonTouched && isReasonEmpty;

  return (
    <>
      <Card className="overflow-hidden border-l-4 border-l-primary shadow-sm">
        <CardHeader className="p-4 pb-2">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              {/* ✅ عرض صورة المسافر أو Skeleton لو لسه بيتحمل */}
              {isLoadingTraveler ? (
                <Skeleton className="h-10 w-10 rounded-full" />
              ) : (
                <Avatar className="h-10 w-10 border">
                  <AvatarImage src={travelerProfile?.photoURL || ""} alt="User Avatar" />
                  <AvatarFallback><User className="h-5 w-5 text-muted-foreground" /></AvatarFallback>
                </Avatar>
              )}
              <div className="flex flex-col">
                {isLoadingTraveler ? (
                  <Skeleton className="h-4 w-28 mb-1" />
                ) : (
                  <div className="flex items-center gap-2">
                    <span className={cn("font-bold text-sm", isGhost && "text-muted-foreground")}>
                      {displayName}
                    </span>
                    {isGhost && (
                      <Badge variant="outline" className="px-1.5 py-0 h-5 text-[10px] bg-slate-100 text-slate-500 gap-1">
                        <Ghost className="h-3 w-3" /><span>{tc('deleted')}</span>
                      </Badge>
                    )}
                  </div>
                )}
                {/* ✅ عرض رقم الهاتف إن وُجد */}
                {!isLoadingTraveler && travelerProfile?.phoneNumber && !isGhost && (
                  <span className="text-xs text-muted-foreground ltr">{travelerProfile.phoneNumber}</span>
                )}
                <span className="text-xs text-muted-foreground">{booking.seats} {tc('seats')}</span>
              </div>
            </div>

            <div className="flex gap-1">
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full"
                onClick={() => !isGhost && setIsChatOpen(true)} disabled={isGhost || isLoadingTraveler} title={tc('privateChat')}>
                <MessageCircle className={cn("h-4 w-4", isGhost ? "text-muted-foreground" : "text-primary")} />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full"
                onClick={() => setIsGroupChatOpen(true)} title={tc('groupChat')}>
                <Users className="h-4 w-4 text-blue-500" />
              </Button>
              {travelerProfile?.phoneNumber && !isGhost && (
                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600"
                  onClick={() => window.open(`tel:${travelerProfile.phoneNumber}`, '_self')}>
                  <Phone className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="details" className="border-b-0">
              <AccordionTrigger className="px-4 py-2 text-sm text-muted-foreground hover:no-underline bg-muted/10">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" /><span>{tc('summary')}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 py-4 space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center text-xs bg-muted/30 p-2 rounded-lg border">
                  <div><p className="text-muted-foreground">{tc('total')}</p><p className="font-bold">{booking.totalPrice}</p></div>
                  <div className="border-r border-l"><p className="text-muted-foreground">{tc('deposit')}</p><p className="font-bold text-green-600">{depositAmount}</p></div>
                  <div><p className="text-muted-foreground">{tc('remaining')}</p><p className="font-bold text-red-500">{remainingAmount}</p></div>
                </div>
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold flex items-center gap-1 text-primary">
                    <Ticket className="h-3 w-3" /> {tc('tickets')}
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

                {/* ✅ بيانات المسافر الإضافية */}
                {!isLoadingTraveler && travelerProfile && !isGhost && (
                  <div className="border rounded-md p-3 space-y-1 bg-muted/20">
                    <h4 className="text-xs font-semibold text-primary mb-2">{tc('travelerData')}</h4>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{tc('fullName')}</span>
                      <span className="font-medium">{travelerProfile.firstName} {travelerProfile.lastName}</span>
                    </div>
                    {travelerProfile.phoneNumber && (
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">{tc('phone')}</span>
                        <a href={`tel:${travelerProfile.phoneNumber}`} className="font-medium text-primary hover:underline ltr">
                          {travelerProfile.phoneNumber}
                        </a>
                      </div>
                    )}
                    {travelerProfile.email && (
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">{tc('email')}</span>
                        <span className="font-medium">{travelerProfile.email}</span>
                      </div>
                    )}
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>

        {booking.status === 'Pending-Carrier-Confirmation' && (
          <CardFooter className="bg-gray-50 p-3 flex gap-2">
            <Button className="flex-1 bg-green-600 hover:bg-green-700 text-white" onClick={handleAccept} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><CheckCircle2 className="w-4 h-4 ml-2" /> {tc('accept')}</>}
            </Button>
            <Button variant="outline" className="flex-1 border-red-200 text-red-700" disabled={loading} onClick={handleReject}>
              <XCircle className="w-4 h-4 ml-2" /> {tc('reject')}
            </Button>
          </CardFooter>
        )}

        {(booking.status === 'Confirmed' || booking.status === 'Pending-Payment') && (
          <CardFooter className="bg-gray-50 p-2 flex flex-col gap-2">
            <Button variant="outline" size="sm" className="w-full gap-2 border-blue-200 text-blue-700 hover:bg-blue-50"
              onClick={() => setIsGroupChatOpen(true)}>
              <MessageSquare className="h-4 w-4" /> {tc('groupChatBtn')}
            </Button>
            <Button variant="destructive" size="sm" className="w-full gap-2 font-bold"
              disabled={loading} onClick={handleOpenCancelDialog}>
              <Ban className="h-4 w-4" /> {tc('cancelPassenger')}
            </Button>
          </CardFooter>
        )}
      </Card>

      <AlertDialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
        <AlertDialogContent className="sm:max-w-[450px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" /> {tc('cancelTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4 pt-2">
                <p className="text-sm text-foreground font-medium">
                  {/* أنت على وشك إلغاء حجز <strong>{displayName}</strong>. سيتم إبلاغ المسافر فوراً. */}
                  {tc('cancelDesc').replace('{name}', displayName || '')}
                </p>
                <div className="space-y-2">
                  <Label htmlFor="cancel-reason" className="text-sm font-semibold text-foreground">
                    {tc('cancelReason')} <span className="text-destructive">*</span>
                  </Label>
                  <Textarea
                    id="cancel-reason"
                    placeholder={tc('cancelPlaceholder')}
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    onBlur={() => setReasonTouched(true)}
                    disabled={loading}
                    className={cn("bg-background resize-none min-h-[90px]", showReasonError && "border-destructive")}
                  />
                  {showReasonError && <p className="text-xs text-destructive">{tc('cancelReasonRequired')}</p>}
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
                  <p className="font-bold">{tc('cancelWarning')}</p>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>{tc('cancelBack')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleCarrierCancelBooking} disabled={loading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin ml-2" /> {tc('cancelling')}</>
                : <><Ban className="h-4 w-4 ml-2" /> {tc('cancelConfirm')}</>}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {isChatOpen && (
        <ChatDialog isOpen={isChatOpen} onOpenChange={setIsChatOpen}
          bookingId={booking.id} otherPartyId={booking.userId} otherPartyName={displayName || tc('traveler')} chatType='private' />
      )}

      {isGroupChatOpen && (
        <ChatDialog isOpen={isGroupChatOpen} onOpenChange={setIsGroupChatOpen}
          trip={{ id: booking.tripId } as any} chatType='group' />
      )}
    </>
  );
}