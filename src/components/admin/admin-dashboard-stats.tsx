'use client';

import { useFirestore } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, Ship, TrendingUp, Handshake, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { collection, query, where, getCountFromServer } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Skeleton } from '../ui/skeleton';
import { cn } from '@/lib/utils';

interface AdminDashboardStatsProps {
  countryFilter: string;
}

/**
 * @component AdminDashboardStats
 * @description THE REINFORCED BROKERAGE SENSOR (SC-603-LEAK-FIX)
 * Doctrine: Daily Flow and Market Vitality metrics.
 * [SC-603]: Strict isolation of Public Audience (Carriers/Travelers) from Staff.
 */
export function AdminDashboardStats({ countryFilter }: AdminDashboardStatsProps) {
  const firestore = useFirestore();
  const [counts, setCounts] = useState({ 
    totalUsers: 0, 
    activeTrips: 0,
    dailyBrokerageFlow: 0, 
    todayTrips: 0 
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!firestore) return;

    const fetchStrategicPulse = async () => {
      setIsLoading(true);
      try {
        const now = new Date();
        const startOfDay = new Date(now.setHours(0,0,0,0)).toISOString();
        const endOfDay = new Date(now.setHours(23,59,59,999)).toISOString();
        
        // [SC-603]: Isolated Audience Query - Excludes Staff
        let usersQuery = query(
            collection(firestore, 'users'),
            where('role', 'in', ['carrier', 'traveler'])
        );

        let tripsQuery = query(collection(firestore, 'trips'), where('status', 'in', ['Planned', 'In-Transit']));
        
        // [SC-575]: Brokerage Pulse - Active confirmed bookings
        let flowQuery = query(
            collection(firestore, 'bookings'), 
            where('status', 'in', ['Confirmed', 'Pending-Payment'])
        );

        // [SC-575]: Today's Volume - Trips scheduled for departure today
        let todayTripsQuery = query(
            collection(firestore, 'trips'), 
            where('status', '==', 'Planned'),
            where('departureDate', '>=', startOfDay),
            where('departureDate', '<=', endOfDay)
        );

        if (countryFilter !== 'all') {
            usersQuery = query(usersQuery, where('operatingCountry', '==', countryFilter));
            todayTripsQuery = query(todayTripsQuery, where('origin', '==', countryFilter));
        }
        
        // Protocol 88: Atomic Batch Aggregation
        const [usersSnap, tripsSnap, flowSnap, todaySnap] = await Promise.all([
          getCountFromServer(usersQuery),
          getCountFromServer(tripsQuery),
          getCountFromServer(flowQuery),
          getCountFromServer(todayTripsQuery),
        ]);

        setCounts({
          totalUsers: usersSnap.data().count,
          activeTrips: tripsSnap.data().count,
          dailyBrokerageFlow: flowSnap.data().count,
          todayTrips: todaySnap.data().count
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
    { title: 'إجمالي الجمهور', value: counts.totalUsers, desc: 'ناقلون ومسافرون فقط', icon: Users, color: "text-blue-600", trend: "up" },
    { title: 'النبض اليومي', value: counts.todayTrips, desc: 'رحلات تنطلق اليوم', icon: TrendingUp, color: "text-primary", trend: "up" },
    { title: 'تدفق الوساطة', value: counts.dailyBrokerageFlow, desc: 'حجوزات نشطة مؤكدة', icon: Handshake, color: "text-green-600", trend: "stable" },
    { title: 'إجمالي الميدان', value: counts.activeTrips, desc: 'كافة الرحلات الجارية', icon: Ship, color: "text-slate-600", trend: "none" },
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
