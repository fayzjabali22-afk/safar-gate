'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, Bell, MessageSquare, CarFront, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useFirestore, useMemoFirebase } from '@/firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { triggerHaptic } from '@/lib/utils';
import { useUserProfile } from '@/hooks/use-user-profile';
import { useLocale } from 'next-intl';

/**
 * @component TicketHeader
 * @description THE UNIVERSAL SMART TICKET HEADER (STERILIZED - V7.2)
 * PWA Optimized: Haptic feedback, Sticky App Shell, Anti-CLS, Strictly scoped listener.
 * Protocol 88: Optimized to single document listener instead of collection query.
 */

interface TicketHeaderProps {
  tripId: string;
  carrierId?: string;
}

export function TicketHeader({ tripId, carrierId }: TicketHeaderProps) {
  const router = useRouter();
  const firestore = useFirestore();
  const locale = useLocale();
  const { profile } = useUserProfile();
  
  const [carrierData, setCarrierData] = useState<any>(null);
  const [unreadChats, setUnreadChats] = useState(0);
  const [isCarrierLoading, setIsCarrierLoading] = useState(true);

  // [PROTOCOL 88]: Sovereign Carrier Pulse Listener
  const carrierRef = useMemoFirebase(() => {
    if (!firestore || !carrierId) return null;
    return doc(firestore, 'users', carrierId);
  }, [firestore, carrierId]);

  useEffect(() => {
    if (!carrierRef) {
      setIsCarrierLoading(false);
      return;
    }
    const unsubscribe = onSnapshot(carrierRef, (snap) => {
      if (snap.exists()) setCarrierData(snap.data());
      setIsCarrierLoading(false);
    });
    return () => unsubscribe();
  }, [carrierRef]);

  // [PROTOCOL 88]: Strictly Scoped Active Room Listener (V7.2 Optimized)
  // Listening to the specific chat document directly saves massive collection reads.
  useEffect(() => {
    if (!firestore || !tripId) return;
    
    const chatDocRef = doc(firestore, 'chats', tripId);
    
    const unsubscribe = onSnapshot(chatDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        // Read unread count from the SSOT field in the chat document
        const unreadCount = data.unreadCounts?.[profile?.id || ''] || 0;
        setUnreadChats(unreadCount);
      }
    });

    return () => unsubscribe();
  }, [firestore, tripId, profile?.id]);

  const handleBack = () => {
    triggerHaptic('light');
    router.back();
  };

  const openChats = () => {
    triggerHaptic('light');
    router.push(`/${locale}/chats`);
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-background/80 backdrop-blur-lg border-b border-primary/10 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-4 h-16 max-w-md mx-auto w-full">
        
        {/* Right: Sovereign Back Button */}
        <Button variant="ghost" size="icon" onClick={handleBack} className="rounded-full hover:bg-primary/5 transition-transform active:scale-90">
          <ChevronRight className="h-6 w-6 text-foreground" />
        </Button>

        {/* Center: Carrier SSOT Card (Anti-CLS) */}
        <div className="flex-1 flex flex-col items-center justify-center animate-in fade-in duration-500">
          {isCarrierLoading ? (
             <div className="flex flex-col items-center gap-1">
                <Skeleton className="h-4 w-24 rounded bg-primary/10" />
                <Skeleton className="h-3 w-16 rounded bg-primary/5" />
             </div>
          ) : carrierData ? (
             <div className="flex flex-col items-center justify-center cursor-pointer group" onClick={() => triggerHaptic('light')}>
                <div className="flex items-center gap-1.5">
                   <h2 className="text-sm font-black text-foreground tracking-tight group-hover:text-primary transition-colors">
                     {carrierData.firstName || carrierData.officeName || 'الكابتن'}
                   </h2>
                   {carrierData.ratingStats?.tier && (
                     <ShieldCheck className="h-3.5 w-3.5 text-primary animate-pulse" />
                   )}
                </div>
                <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-bold uppercase tracking-widest">
                   <CarFront className="h-3 w-3 text-primary/60" />
                   <span>{carrierData.vehicleType || 'مركبة سياحية'}</span>
                </div>
             </div>
          ) : (
             <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest animate-pulse">بانتظار الناقل</span>
          )}
        </div>

        {/* Left: Active Room Tools (Notifications & Chat) */}
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="rounded-full relative hover:bg-primary/5" onClick={() => triggerHaptic('light')}>
            <Bell className="h-5 w-5 text-foreground" />
          </Button>
          
          <Button variant="ghost" size="icon" className="rounded-full relative hover:bg-primary/5" onClick={openChats}>
            <MessageSquare className="h-5 w-5 text-foreground" />
            {unreadChats > 0 && (
              <span className="absolute top-1 right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-destructive border border-background"></span>
              </span>
            )}
          </Button>
        </div>

      </div>
    </header>
  );
}
