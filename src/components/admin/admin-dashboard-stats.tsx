
'use client';

import { useFirestore } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { TrendingUp, Users, Ship, Wallet, CreditCard, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { collection, query, where, getCountFromServer } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Skeleton } from '../ui/skeleton';
import { cn } from '@/lib/utils';

interface AdminDashboardStatsProps {
  countryFilter: string;
}

/**
 * @component AdminDashboardStats
 * @description THE STRATEGIC PULSE SENSOR (SC-571-REINFORCED)
 * Doctrine: Unified metrics based on Geographic Context.
 */
export function AdminDashboardStats({ countryFilter }: AdminDashboardStatsProps) {
  const firestore = useFirestore();
  const [counts, setCounts] = useState<{ 
    totalUsers: number, 
    activeTrips: number,
    pendingTreasury: number,
    arrearsCount: number 
  }>({ totalUsers: 0, activeTrips: 0, pendingTreasury: 0, arrearsCount: 0 });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!firestore) return;

    const fetchStrategicPulse = async () => {
      setIsLoading(true);
      try {
        // 1. Base Artery Queries
        let usersQuery = collection(firestore, 'users');
        let tripsQuery = query(collection(firestore, 'trips'), where('status', 'in', ['Planned', 'In-Transit']));
        let treasuryQuery = query(collection(firestore, 'topup_requests'), where('status', '==', 'PENDING'));
        let arrearsQuery = query(collection(firestore, 'users'), where('walletBalance', '<', 0));

        // 2. Apply Geo-Fencing (Protocol 88)
        if (countryFilter !== 'all') {
            usersQuery = query(usersQuery, where('operatingCountry', '==', countryFilter));
            // Note: Trips are filtered by origin/destination country in future iterations
            // For now, users/carriers are the primary geo-context
        }
        
        // 3. Sovereign Batch Pulse (Single Network Trip)
        const [usersSnap, tripsSnap, treasurySnap, arrearsSnap] = await Promise.all([
          getCountFromServer(usersQuery),
          getCountFromServer(tripsQuery),
          getCountFromServer(treasuryQuery),
          getCountFromServer(arrearsQuery),
        ]);

        setCounts({
          totalUsers: usersSnap.data().count,
          activeTrips: tripsSnap.data().count,
          pendingTreasury: treasurySnap.data().count,
          arrearsCount: arrearsSnap.data().count
        });

      } catch (error) {
        console.error("[Sovereign Stats] Pulse Rupture:", error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchStrategicPulse();

  }, [firestore, countryFilter]);

  const strategicMetrics = [
    {
      title: 'إجمالي مواطني القلعة',
      value: counts.totalUsers,
      desc: 'ناقلون ومسافرون نشطون',
      icon: Users,
      color: "text-blue-600",
      trend: "up"
    },
    {
      title: 'نبض العمليات (نشط)',
      value: counts.activeTrips,
      desc: 'رحلات قيد التنفيذ والجدولة',
      icon: Ship,
      color: "text-primary",
      trend: "up"
    },
    {
      title: 'الخزينة (معلق)',
      value: counts.pendingTreasury,
      desc: 'طلبات شحن تنتظر التوثيق',
      icon: Wallet,
      color: counts.pendingTreasury > 0 ? "text-orange-600" : "text-green-600",
      trend: counts.pendingTreasury > 5 ? "up" : "stable"
    },
    {
      title: 'ذمم الاشتراك المتأخرة',
      value: counts.arrearsCount,
      desc: 'ناقلون برصيد سالب',
      icon: CreditCard,
      color: counts.arrearsCount > 0 ? "text-destructive" : "text-muted-foreground",
      trend: counts.arrearsCount > 0 ? "down" : "stable"
    },
  ];

  if (isLoading) {
    return (
       <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
            <Card key={i} className="border-primary/10 shadow-sm">
                <CardHeader className="p-4 pb-2"><Skeleton className="h-4 w-2/3" /></CardHeader>
                <CardContent className="p-4 pt-0"><Skeleton className="h-8 w-1/2" /></CardContent>
            </Card>
        ))}
       </div>
    )
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {strategicMetrics.map((m, i) => (
        <Card key={i} className="hover:shadow-md transition-all group border-primary/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
            <CardTitle className="text-[10px] uppercase font-black tracking-widest text-muted-foreground">{m.title}</CardTitle>
            <m.icon className={cn("h-4 w-4", m.color)} />
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="flex items-baseline gap-2">
                <div className={cn("text-2xl font-black", m.color)}>{m.value}</div>
                {m.trend === 'up' && <ArrowUpRight className="h-3 w-3 text-green-500" />}
                {m.trend === 'down' && <ArrowDownRight className="h-3 w-3 text-destructive" />}
            </div>
            <CardDescription className="text-[10px] mt-1 font-medium">{m.desc}</CardDescription>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
