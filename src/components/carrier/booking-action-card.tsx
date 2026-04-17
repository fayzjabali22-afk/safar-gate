'use client';

/**
 * @component BookingActionCard
 * @description THE CARRIER COMMAND HUB (V20.0 - LUXURY)
 * [SCR-061]: Injected "Deposit Voucher Verification" hub.
 */

import { useState } from 'react';
import type { Booking, UserProfile } from '@/lib/data';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileDigit, ShieldCheck, Loader2, MessageSquare, Users, CheckCircle2, XCircle } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useTripActions } from '@/hooks/use-trip-actions';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { cn, triggerHaptic } from '@/lib/utils';

export function BookingActionCard({ booking, onReject }: any) {
  const firestore = useFirestore();
  const { verifyBookingReceipt, isProcessing } = useTripActions();

  const travelerRef = useMemoFirebase(() => 
    (firestore && booking.userId) ? doc(firestore, 'users', booking.userId) : null
  , [firestore, booking.userId]);

  const { data: travelerProfile } = useDoc<UserProfile>(travelerRef);
  const displayName = travelerProfile?.firstName || 'مسافر';
  const isThisProcessing = isProcessing === `verify-${booking.id}`;

  return (
    <Card className={cn(
      "overflow-hidden border-2 transition-all duration-500 rounded-[2.5rem] bg-card/40 backdrop-blur-xl shadow-2xl relative group",
      booking.status === 'Pending-Payment-Verification' ? "border-blue-500/40" : "border-primary/10"
    )}>
      <div className={cn(
          "absolute top-0 right-0 w-1.5 h-full",
          booking.status === 'Pending-Payment-Verification' ? "bg-blue-500 animate-pulse" : "bg-primary/40 group-hover:bg-primary"
      )} />

      <CardHeader className="p-6">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16 border-2 border-background shadow-2xl ring-1 ring-white/10">
              <AvatarImage src={travelerProfile?.photoURL || ""} alt="Avatar" />
              <AvatarFallback className="bg-primary/10 text-primary font-black italic">{displayName[0]}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <span className="font-black text-xl text-white italic uppercase">{displayName}</span>
              <Badge className="bg-white/5 text-white border-white/10 font-black text-[9px] mt-1 w-fit">{booking.seats} مقاعد</Badge>
            </div>
          </div>
          <div className="flex gap-2">
              <Button variant="outline" size="icon" className="h-11 w-11 rounded-2xl bg-white/5 border-white/10"><MessageSquare className="h-5 w-5" /></Button>
              <Button variant="outline" size="icon" className="h-11 w-11 rounded-2xl bg-blue-500/5 border-blue-500/20 text-blue-400"><Users className="h-5 w-5" /></Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 pt-0 space-y-6">
         {booking.status === 'Pending-Payment-Verification' && (
           <div className="space-y-6 animate-in zoom-in duration-500">
             <div className="w-full flex flex-col items-center gap-2 py-6 bg-blue-500/10 border-2 border-dashed border-blue-500/30 rounded-[2.5rem] shadow-inner">
                <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.4em] flex items-center gap-2"><FileDigit className="h-4 w-4" /> السند الرقمي</span>
                <span className="text-4xl font-black font-mono text-blue-400 tracking-[0.2em]">{booking.depositVoucherId || '---'}</span>
             </div>
             <Button 
                className="w-full h-16 bg-blue-600 hover:bg-blue-700 text-white gap-4 font-black text-xl rounded-3xl shadow-xl transition-all"
                onClick={() => { triggerHaptic('success'); verifyBookingReceipt(booking); }}
                disabled={isThisProcessing}
             >
               {isThisProcessing ? <Loader2 className="h-7 w-7 animate-spin" /> : <><ShieldCheck className="h-7 w-7" /> ختم استلام العربون ✅</>}
             </Button>
           </div>
         )}

         {booking.status === 'Pending-Carrier-Confirmation' && (
           <div className="flex gap-4">
             <Button className="flex-1 h-14 bg-green-600 hover:bg-green-700 text-white font-black text-lg rounded-2xl shadow-lg transition-all">قبول</Button>
             <Button variant="outline" className="flex-1 h-14 border-red-500/20 text-red-500 font-black text-lg rounded-2xl bg-red-500/5 hover:bg-red-500" onClick={() => onReject(booking.id)}>رفض</Button>
           </div>
         )}
      </CardContent>
    </Card>
  );
}