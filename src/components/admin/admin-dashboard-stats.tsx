'use client';

import { useFirestore } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, Ship, TrendingUp, Handshake, ArrowRightCircle, Loader2 } from 'lucide-react';
import { collection, query, where, getCountFromServer } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useRouter, useSearchParams } from 'next/navigation';

interface AdminDashboardStatsProps {
  countryFilter: string;
}

/**
 * @component AdminDashboardStats
 * @description THE INTERACTIVE GATEWAY (SC-612-DEEP-DIVE)
 * [SC-612]: Cards are now clickable portals to detailed analytics pages.
 * Protocol 88: Lightweight counting only.
 */
export function AdminDashboardStats({ countryFilter }: AdminDashboardStatsProps) {
  const firestore = useFirestore();
  const router = useRouter();
  const searchParams = useSearchParams();
  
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
        
        let usersQuery = query(
            collection(firestore, 'users'),
            where('role', 'in', ['carrier', 'traveler'])
        );

        let tripsQuery = query(collection(firestore, 'trips'), where('status', 'in', ['Planned', 'In-Transit']));
        
        let flowQuery = query(
            collection(firestore, 'bookings'), 
            where('status', 'in', ['Confirmed', 'Pending-Payment'])
        );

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

  const navigateTo = (path: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (countryFilter !== 'all') params.set('country', countryFilter);
    router.push(`/admin/analytics/${path}?${params.toString()}`);
  };

  const strategicMetrics = [
    { 
        id: 'growth',
        title: 'إجمالي الجمهور', 
        value: counts.totalUsers, 
        desc: 'تحليل النمو والاكتساب ↗', 
        icon: Users, 
        color: "text-blue-600", 
        path: 'growth'
    },
    { 
        id: 'pulse',
        title: 'النبض اليومي', 
        value: counts.todayTrips, 
        desc: 'رصد التدفق الأسبوعي ↗', 
        icon: TrendingUp, 
        color: "text-primary", 
        path: 'pulse' 
    },
    { 
        id: 'brokerage',
        title: 'تدفق الوساطة', 
        value: counts.dailyBrokerageFlow, 
        desc: 'حجوزات نشطة مؤكدة', 
        icon: Handshake, 
        color: "text-green-600", 
        path: null 
    },
    { 
        id: 'routes',
        title: 'إجمالي الميدان', 
        value: counts.activeTrips, 
        desc: 'خارطة المسارات الحيوية ↗', 
        icon: Ship, 
        color: "text-slate-600", 
        path: 'routes' 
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
        <Card 
            key={i} 
            onClick={() => m.path && navigateTo(m.path)}
            className={cn(
                "border-primary/10 shadow-sm transition-all duration-300 relative overflow-hidden group",
                m.path ? "cursor-pointer hover:shadow-md hover:border-primary/30 hover:-translate-y-1" : "opacity-90"
            )}
        >
          <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-transparent via-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
            <CardTitle className="text-[10px] uppercase font-black tracking-widest text-muted-foreground group-hover:text-primary transition-colors">
                {m.title}
            </CardTitle>
            <m.icon className={cn("h-4 w-4 transition-transform group-hover:scale-110", m.color)} />
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="flex items-baseline gap-2">
                <div className={cn("text-2xl font-black", m.color)}>{m.value}</div>
                {m.path && <ArrowRightCircle className="h-4 w-4 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-300 text-muted-foreground" />}
            </div>
            <CardDescription className="text-[10px] mt-1 font-medium">{m.desc}</CardDescription>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
