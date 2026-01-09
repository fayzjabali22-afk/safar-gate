'use client';
import { useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    CardFooter,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileCheck, ShieldCheck } from 'lucide-react';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, orderBy, limit, where } from 'firebase/firestore';
import type { Booking } from '@/lib/data';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { arSA } from 'date-fns/locale';

function AuditLogsPage() {
  const firestore = useFirestore();

  const bookingsQuery = useMemo(() => {
    if (!firestore) return null;
    return query(
      collection(firestore, 'bookings'),
      where('status', '==', 'Confirmed'),
      orderBy('consentTimestamp', 'desc'),
      limit(20)
    );
  }, [firestore]);

  const { data: bookings, isLoading } = useCollection<Booking>(bookingsQuery);
  
  const safeFormatTimestamp = (timestamp: any) => {
    if (!timestamp?.toDate) return 'غير متوفر';
    try {
        return format(timestamp.toDate(), 'd MMMM yyyy, h:mm:ss a', { locale: arSA });
    } catch {
        return 'تاريخ غير صالح';
    }
  }

  const renderTableBody = () => {
    if (isLoading) {
        return [...Array(5)].map((_, i) => (
            <TableRow key={i}>
                <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                <TableCell><Skeleton className="h-4 w-full" /></TableCell>
            </TableRow>
        ));
    }
    
    if (!bookings || bookings.length === 0) {
        return (
            <TableRow>
                <TableCell colSpan={4} className="text-center h-24">
                    لا توجد سجلات موافقة قانونية حتى الآن.
                </TableCell>
            </TableRow>
        );
    }
    
    return bookings.map(booking => (
        <TableRow key={booking.id}>
            <TableCell className="font-mono text-xs">{booking.id}</TableCell>
            <TableCell className="font-mono text-xs">{booking.carrierId}</TableCell>
            <TableCell className="font-mono text-xs">{booking.userId}</TableCell>
            <TableCell className="font-semibold">{safeFormatTimestamp(booking.consentTimestamp)}</TableCell>
        </TableRow>
    ));
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <FileCheck className="h-6 w-6 text-primary"/>
            سجل التدقيق القانوني
        </CardTitle>
        <CardDescription>
            عرض للحجوزات التي تمت عليها الموافقة القانونية من الأطراف المعنية مع توقيتها الزمني.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>معرف الحجز</TableHead>
              <TableHead>معرف الناقل</TableHead>
              <TableHead>معرف المسافر</TableHead>
              <TableHead>توقيت الموافقة القانونية</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {renderTableBody()}
          </TableBody>
        </Table>
      </CardContent>
      <CardFooter>
         <p className="text-xs text-muted-foreground">
            <ShieldCheck className="inline h-3 w-3 ml-1"/>
            جميع العمليات أعلاه تمت بموافقة مباشرة من الأطراف المعنية. دور المنصة يقتصر على الربط التقني.
        </p>
      </CardFooter>
    </Card>
  );
}

export default AuditLogsPage;
