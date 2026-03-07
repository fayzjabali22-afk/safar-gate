
'use client';
import { useState } from 'react';
import type { Booking, UserProfile } from '@/lib/data';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Phone,
  MessageCircle,
  Users,
  Ticket,
  User,
  Loader2,
  CheckCircle2, 
  XCircle,
  Ghost,
  Ban
} from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@/components/ui/accordion';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ChatDialog } from '@/components/chat/chat-dialog';
import { useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useTripActions } from '@/hooks/use-trip-actions';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface BookingActionCardProps {
  booking: Booking;
  travelerProfile?: UserProfile | null; // [SC-687] Injected Identity
  onReject: (bookingId: string) => Promise<void>;
}

/**
 * @component BookingActionCard
 * @description THE INDEPENDENT IDENTITY CARD (DIAMOND STERILIZED - SC-687)
 * [SC-687]: Eradicated internal useDoc. Now a pure presentational island.
 * Protocol 43: Absolute Independence from Firestore internals.
 */
export function BookingActionCard({ booking, travelerProfile, onReject }: BookingActionCardProps) {
  const [loading, setLoading] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();
  const { cancelTrip } = useTripActions();

  const isGhost = !travelerProfile || travelerProfile.isDeactivated;
  const displayName = isGhost ? booking.passengersDetails?.[0]?.name || 'مسافر (غير معرف)' : travelerProfile?.firstName;

  const getTicketId = (index: number) => `#${booking.id.slice(-4).toUpperCase()}-${index + 1}`;
  const depositAmount = (booking.totalPrice * 0.10).toFixed(2);
  const remainingAmount = (booking.totalPrice - parseFloat(depositAmount)).toFixed(2);
  
  const handleAccept = async () => {
    setLoading(true);
    try {
      const { doc, updateDoc, serverTimestamp } = await import('firebase/firestore');
      const bookingRef = doc(firestore!, 'bookings', booking.id);
      await updateDoc(bookingRef, { status: 'Pending-Payment', updatedAt: serverTimestamp() });
      toast({ title: 'تم قبول الرحلة بنجاح ✅' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'خطأ في العملية' });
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
      setLoading(true);
      const res = await cancelTrip({ id: booking.tripId } as any, booking);
      if (res === 'cancelled') {
          toast({ title: "تم إلغاء الراكب بنجاح" });
      }
      setLoading(false);
  };

  return (
    <>
      <Card className="overflow-hidden border-l-4 border-l-primary shadow-sm">
        <CardHeader className="p-4 pb-2">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border">
                <AvatarImage src={travelerProfile?.photoURL || ""} alt="User Avatar" />
                <AvatarFallback><User className="h-5 w-5 text-muted-foreground" /></AvatarFallback>
              </Avatar>
              <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                      <span className={cn("font-bold text-sm", isGhost && "text-muted-foreground")}>
                          {displayName}
                      </span>
                      {isGhost && (
                          <Badge variant="outline" className="px-1.5 py-0 h-5 text-[10px] bg-slate-100 text-slate-500 gap-1">
                              <Ghost className="h-3 w-3" />
                              <span>محذوف</span>
                          </Badge>
                      )}
                  </div>
                  <span className="text-xs text-muted-foreground">{booking.seats} مقاعد</span>
              </div>
            </div>
            
            <div className="flex gap-1">
              <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 rounded-full"
                  onClick={() => !isGhost && setIsChatOpen(true)} 
                  disabled={isGhost}
              >
                  <MessageCircle className={cn("h-4 w-4", isGhost ? "text-muted-foreground" : "text-primary")} />
              </Button>
              {travelerProfile?.phoneNumber && !isGhost && (
                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => window.open(`tel:${travelerProfile.phoneNumber}`, '_self')}>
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
                  <Users className="h-4 w-4" />
                  <span>ملخص الركاب والمالية</span>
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

        {(booking.status === 'Confirmed' || booking.status === 'Pending-Payment') && (
            <CardFooter className="bg-gray-50 p-2">
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="w-full text-red-600 hover:bg-red-50 gap-2" disabled={loading}>
                            <Ban className="h-4 w-4" /> إلغاء حجز الراكب
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>إلغاء حجز الراكب</AlertDialogTitle>
                            <AlertDialogDescription>هل أنت متأكد؟ سيتم إرسال إشعار للمسافر وتحرير المقعد.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>تراجع</AlertDialogCancel>
                            <AlertDialogAction onClick={handleCarrierCancelBooking} className="bg-destructive text-white">إلغاء الحجز</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </CardFooter>
        )}
      </Card>
      
      {isChatOpen && (
          <ChatDialog isOpen={isChatOpen} onOpenChange={setIsChatOpen} bookingId={booking.id} otherPartyId={booking.userId} otherPartyName={displayName || 'المسافر'} />
      )}
    </>
  );
}
