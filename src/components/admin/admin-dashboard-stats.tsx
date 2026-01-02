'use client';

import { useCollection, useFirestore } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, Briefcase, Users, PackageSearch } from 'lucide-react';
import { collection, query, where } from 'firebase/firestore';
import { useMemo } from 'react';
import { Skeleton } from '../ui/skeleton';

interface AdminDashboardStatsProps {
  isLoading: boolean;
}

export function AdminDashboardStats({ isLoading }: AdminDashboardStatsProps) {
  const firestore = useFirestore();

  const usersQuery = useMemo(() => {
    if (!firestore || isLoading) return null;
    return collection(firestore, 'users');
  }, [firestore, isLoading]);

  const carriersQuery = useMemo(() => {
    if (!firestore || isLoading) return null;
    return query(collection(firestore, 'users'), where('role', '==', 'carrier'));
  }, [firestore, isLoading]);
  
  const tripsQuery = useMemo(() => {
    if (!firestore || isLoading) return null;
    return collection(firestore, 'trips');
  }, [firestore, isLoading]);

  const { data: usersData, isLoading: isUsersLoading } = useCollection(usersQuery);
  const { data: carriersData, isLoading: isCarriersLoading } = useCollection(carriersQuery);
  const { data: tripsData, isLoading: isTripsLoading } = useCollection(tripsQuery);
  
  const finalIsLoading = isLoading || isUsersLoading || isCarriersLoading || isTripsLoading;

  const stats = [
    {
      title: 'إجمالي المستخدمين',
      value: usersData?.length.toString() ?? '0',
      icon: Users,
    },
    {
      title: 'إجمالي الناقلين',
      value: carriersData?.length.toString() ?? '0',
      icon: Briefcase,
    },
    {
      title: 'إجمالي الرحلات',
      value: tripsData?.length.toString() ?? '0',
      icon: PackageSearch,
    },
    {
      title: 'إجمالي الأرباح (محاكاة)',
      value: '1,250 د.أ',
      icon: DollarSign,
    },
  ];

  if (finalIsLoading) {
    return (
       <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
            <Card key={i}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-4 w-4" />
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
            <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
            </Card>
        ))}
        </div>
    </div>
  );
}
