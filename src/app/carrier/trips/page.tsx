'use client';
import { useMemo } from 'react';
import { MyTripsList } from '@/components/carrier/my-trips-list';
import type { Trip, Booking } from '@/lib/data';
import { Skeleton } from '@/components/ui/skeleton';
const getCityName = (city: string) => city;
import { useFirestore, useCollection, useUser } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';

function LoadingState() {
    return (
      <div className="space-y-6">
          <Skeleton key="header-1" className="h-8 w-48 rounded-lg mb-4" />
          <div className="space-y-3">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-48 w-full rounded-lg" />)}
          </div>
      </div>
    );
}

export default function CarrierTripsPage() {
    const { user } = useUser();
    const firestore = useFirestore();

    const activeTripsQuery = useMemo(() => {
        if (!firestore || !user) return null;
        return query(
            collection(firestore, 'trips'),
            where('carrierId', '==', user.uid),
            where('status', 'in', ['Planned', 'In-Transit'])
        );
    }, [firestore, user]);

    
    const { data: activeTrips, isLoading: isLoadingTrips } = useCollection<Trip>(activeTripsQuery);
    
    const isLoading = isLoadingTrips;

    if (isLoading) {
        return <LoadingState />;
    }

    return (
        <div className="space-y-8 w-full">
            <header>
                <h1 className="text-xl md:text-2xl font-bold">إدارة الرحلات المجدولة</h1>
                <p className="text-muted-foreground text-sm md:text-base">
                   أدرْ رحلاتك النشطة، وعدّل تفاصيلها، وتابع المسافرين المؤكدين فيها.
                </p>
            </header>
            
            <main className="space-y-8">
                <MyTripsList 
                    trips={activeTrips || []}
                    pendingBookingsMap={new Map()}
                />
            </main>
        </div>
    );
}
