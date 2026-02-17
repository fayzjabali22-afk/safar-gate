'use client';

import { useMemo } from 'react';
import { useFirestore, useDoc } from '@/firebase';
import { doc } from 'firebase/firestore';
import type { UserProfile } from '@/lib/data';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

export function FromCarrierInfo({ carrierId }: { carrierId: string }) {
    const firestore = useFirestore();
    const carrierRef = useMemo(() => {
        if (!firestore) return null;
        return doc(firestore, 'users', carrierId);
    }, [firestore, carrierId]);

    const { data: carrier, isLoading: loading } = useDoc<UserProfile>(carrierRef);

    if (loading) {
        return (
            <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className='space-y-1'>
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-16" />
                </div>
            </div>
        );
    }
    
    if (!carrier) return <p className="text-xs text-muted-foreground">ناقل غير معروف</p>;

    return (
        <div className="flex items-center gap-3">
             <Avatar className="h-8 w-8">
                <AvatarFallback>{carrier.firstName?.charAt(0) || 'U'}</AvatarFallback>
            </Avatar>
            <div>
                 <p className="text-sm font-bold">{carrier.firstName} {carrier.lastName}</p>
                 <p className="text-xs text-muted-foreground">زميل ناقل</p>
            </div>
        </div>
    );
}
