'use client';

import { useFirestore } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, Briefcase, Users, Ship, Wallet } from 'lucide-react';
import { collection, query, where, getCountFromServer } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Skeleton } from '../ui/skeleton';

/**
 * @component AdminDashboardStats
 * @description THE REINFORCED PULSE SENSOR (SC-570-FIX)
 * Protocol 88: Unified batch queries via Promise.all.
 * Injected: Pending Finance sensor for Sovereign Treasury monitoring.
 */
export function AdminDashboardStats() {
  const firestore = useFirestore();
  const [counts, setCounts] = useState<{ 
    users: number, 
    carriers: number, 
    trips: number,
    pendingFinance: number 
  }>({ users: 0, carriers: 0, trips: 0, pendingFinance: 0 });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!firestore) return;

    const fetchCounts = async () => {
      try {
        const usersQuery = collection(firestore, 'users');
        const carriersQuery = query(collection(firestore, 'users'), where('role', '==', 'carrier'));
        const tripsQuery = collection(firestore, 'trips');
        // [Injected]: المستشعر المالي للطلبات المعلقة
        const financeQuery = query(collection(firestore, 'topup_requests'), where('status', '==', 'PENDING'));
        
        // Protocol 88: Unified network pulse
        const [usersSnap, carriersSnap, tripsSnap, financeSnap] = await Promise.all([
          getCountFromServer(usersQuery),
          getCountFromServer(carriersQuery),
          getCountFromServer(tripsQuery),
          getCountFromServer(financeQuery),
        ]);

        setCounts({
          users: usersSnap.data().count,
          carriers: carriersSnap.data().count,
          trips: tripsSnap.data().count,
          pendingFinance: financeSnap.data().count
        });

      } catch (error) {
        console.error("[Sovereign Stats] Pulse lost:", error);
        setCounts({ users: -1, carriers: -1, trips: -1, pendingFinance: -1 });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchCounts();

  }, [firestore]);


  const stats = [
    {
      title: 'إجمالي المستخدمين',
      value: counts.users >= 0 ? counts.users.toString() : 'خطأ',
      icon: Users,
      color: "text-blue-600"
    },
    {
      title: 'إجمالي الناقلين',
      value: counts.carriers >= 0 ? counts.carriers.toString() : 'خطأ',
      icon: Briefcase,
      color: "text-primary"
    },
    {
      title: 'إجمالي الرحلات',
      value: counts.trips >= 0 ? counts.trips.toString() : 'خطأ',
      icon: Ship,
      color: "text-indigo-600"
    },
    {
      title: 'الخزينة (طلبات معلقة)',
      value: counts.pendingFinance >= 0 ? counts.pendingFinance.toString() : 'خطأ',
      icon: Wallet,
      color: counts.pendingFinance > 0 ? "text-red-600 animate-pulse" : "text-green-600"
    },
  ];

  if (isLoading) {
    return (
       <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
            <Card key={i}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-4 w-4 rounded-full" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-8 w-1/2" />
                </CardContent>
            </Card>
        ))}
       </div>
    )
  }

  return (
    <div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
            <Card key={stat.title} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
                <div className={`text-2xl font-black ${stat.color}`}>{stat.value}</div>
            </CardContent>
            </Card>
        ))}
        </div>
    </div>
  );
}
