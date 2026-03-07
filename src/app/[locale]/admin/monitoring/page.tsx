
'use client';

import { useMemo } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Zap, Activity, MessageSquare, Clock, ShieldCheck } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/formatters';
import { useLocale } from 'next-intl';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

/**
 * @page PulseMonitoringPage
 * @description THE REINFORCED SOVEREIGN EYE (SC-710)
 * [SC-710]: Visualizing Active Pulse and Snapshotting Readiness.
 * Protocol 12: Forensic visibility into In-Transit trips.
 */
export default function PulseMonitoringPage() {
  const firestore = useFirestore();
  const locale = useLocale();

  const pulseQuery = useMemo(() => {
    if (!firestore) return null;
    return query(
      collection(firestore, 'trips'),
      where('status', '==', 'In-Transit'),
      orderBy('updatedAt', 'desc'),
      limit(20)
    );
  }, [firestore]);

  const { data: activeTrips, isLoading } = useCollection(pulseQuery);

  return (
    <div className="space-y-6 animate-in fade-in duration-700" dir="rtl">
      <header className="border-b pb-6">
        <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
          <Zap className="h-8 w-8 text-primary animate-pulse" />
          محرك النبض والرقابة الحية
        </h1>
        <p className="text-muted-foreground text-sm mt-1">مراقبة الرحلات النشطة وضمان سلامة التدفق الميداني [SC-710].</p>
      </header>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-black uppercase text-muted-foreground">النبض الميداني</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-primary">{activeTrips?.length || 0}</div>
            <p className="text-[10px] text-muted-foreground mt-1">رحلات قيد التنفيذ الآن</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-xl overflow-hidden bg-card">
        <CardHeader className="bg-muted/30 border-b">
          <CardTitle className="text-lg font-black flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            رادار الحركة المباشرة
          </CardTitle>
          <CardDescription>التحقق من التزام الكوادر وتوقيتات الوصول المفترضة.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 space-y-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : activeTrips?.length === 0 ? (
            <div className="p-20 text-center text-muted-foreground flex flex-col items-center gap-3">
              <ShieldCheck className="h-12 w-12 opacity-20" />
              <p className="font-bold">الميدان هادئ حالياً. لا توجد رحلات قيد الحركة.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/10">
                  <TableHead className="text-right">الرحلة</TableHead>
                  <TableHead className="text-right">الناقل</TableHead>
                  <TableHead className="text-right">بدء النبض</TableHead>
                  <TableHead className="text-center">الحالة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activeTrips?.map((trip: any) => (
                  <TableRow key={trip.id} className="hover:bg-muted/5 transition-colors">
                    <TableCell className="font-bold">{trip.origin} ➝ {trip.destination}</TableCell>
                    <TableCell className="text-xs">{trip.carrierName}</TableCell>
                    <TableCell className="text-[10px] font-mono">{formatDate(trip.actualDepartureTime || trip.updatedAt, 'HH:mm - dd/MM', locale)}</TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-green-600 animate-pulse">LIVE PULSE</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
