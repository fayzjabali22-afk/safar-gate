'use client';

import { useMemo } from 'react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Trip } from '@/lib/data';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Activity, MapPin, DollarSign, ArrowRight, Copy, CheckCircle2 } from 'lucide-react';
import { getCityName } from '@/lib/constants';
import { useLocale } from 'next-intl';
import { cn, triggerHaptic } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

/**
 * @component RecentOpsList
 * @description THE REINFORCED OPERATIONS LEDGER (STERILIZED - V1.5 - SC-847)
 * [V1.5]: Injected "Magic Vault": Link copy for pending tickets.
 * Protocol 43: Zero-Waste data binding.
 */

interface RecentOpsListProps {
  userId: string | undefined;
  isMaster: boolean;
}

export function RecentOpsList({ userId, isMaster }: RecentOpsListProps) {
  const firestore = useFirestore();
  const locale = useLocale();
  const { toast } = useToast();

  const recentProxiesQuery = useMemoFirebase(() => {
    if (!firestore || !userId || isMaster) return null;
    return query(
      collection(firestore, 'trips'),
      where('agentId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(5)
    );
  }, [firestore, userId, isMaster]);

  const { data: recentProxies, isLoading } = useCollection<Trip>(recentProxiesQuery);

  const displayData = useMemo(() => {
    if (isMaster) {
      return [
        { id: 'm1', passengerName: 'أحمد علي', origin: 'amman', destination: 'riyadh', status: 'Confirmed', agentFee: 15 },
        { id: 'm2', passengerName: 'سارة محمد', origin: 'zarqa', destination: 'jeddah', status: 'Pending-Carrier-Confirmation', agentFee: 10 }
      ];
    }
    return recentProxies || [];
  }, [recentProxies, isMaster]);

  const handleCopyMagicLink = (tripId: string) => {
    triggerHaptic('success');
    const baseUrl = window.location.origin;
    const fullLink = `${baseUrl}/${locale}/ticket/${tripId}`;
    navigator.clipboard.writeText(fullLink);
    toast({
        title: "تم نسخ الرابط السيادي 📋",
        description: "الرابط جاهز للإرسال للمسافر الآن."
    });
  };

  if (isLoading && !isMaster) {
    return (
      <div className="space-y-2">
        {[1, 2].map((i) => (
          <div key={i} className="h-20 w-full bg-muted/20 animate-pulse rounded-[1.5rem]" />
        ))}
      </div>
    );
  }

  if (displayData.length === 0) {
    return (
      <div className="p-8 text-center text-[10px] text-muted-foreground bg-muted/5 rounded-[1.5rem] border-2 border-dashed border-primary/5">
        لم يتم رصد أي عمليات ميدانية مسجلة باسمك بعد.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {displayData.map((trip: any) => {
        const isPending = trip.status === 'Pending-Carrier-Confirmation' || trip.status === 'Awaiting-Offers';
        
        return (
          <Card 
            key={trip.id} 
            className={cn(
              "border border-border/50 p-4 rounded-[1.5rem] flex justify-between items-center transition-all hover:bg-muted/5 group",
              isMaster && "border-dashed opacity-80"
            )}
          >
            <div className="flex items-center gap-3 text-right">
              <div className={cn(
                "h-2 w-2 rounded-full",
                trip.status === 'Confirmed' || trip.status === 'Completed' ? "bg-emerald-500" : "bg-amber-500 animate-pulse"
              )} />
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs font-black text-foreground">{trip.passengerName || 'عميل سيادي'}</p>
                  {isMaster && <Badge variant="outline" className="text-[7px] h-3.5 px-1 uppercase opacity-50">Preview</Badge>}
                </div>
                <p className="text-[10px] text-muted-foreground font-bold flex items-center gap-1">
                  <MapPin className="h-2.5 w-2.5 text-primary/60" />
                  {getCityName(trip.origin, locale)} <ArrowRight className="h-2 w-2 mx-0.5 opacity-30" /> {getCityName(trip.destination, locale)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
                {isPending && !isMaster && (
                    <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-9 w-9 rounded-xl bg-primary/10 text-primary border border-primary/5 hover:bg-primary hover:text-black transition-all"
                        onClick={() => handleCopyMagicLink(trip.id)}
                    >
                        <Copy className="h-4 w-4" />
                    </Button>
                )}
                
                <div className="text-left space-y-1">
                    <div className="flex items-center gap-1.5 justify-end">
                        <span className="text-[10px] font-black text-emerald-600">+{trip.agentFee || 0}</span>
                        <DollarSign className="h-3 w-3 text-emerald-600" />
                    </div>
                    <Badge variant="secondary" className="text-[8px] font-black bg-muted/50 rounded-full px-2 py-0">
                        {trip.status === 'Pending-Carrier-Confirmation' ? 'بانتظار الناقل' : 'منشور للسوق'}
                    </Badge>
                </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
