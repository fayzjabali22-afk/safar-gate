'use client';

import { useMemo, useEffect, useState } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Zap, Activity, ShieldCheck, MapPin, Clock } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/formatters';
import { useLocale } from 'next-intl';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useStrategicIntelligence } from '@/hooks/use-strategic-intelligence';
import { useSearchParams } from 'next/navigation';

/**
 * @page PulseMonitoringPage
 * @description THE REINFORCED SOVEREIGN EYE (DIAMOND STERILIZED - SC-803)
 * [SC-803]: Enforced SSOT via Strategic Intelligence metrics.
 * [NEUTRALITY]: Eradicated action buttons to enforce the Neutral Broker Policy.
 * Protocol 12: Forensic visibility without operational interference.
 */
export default function PulseMonitoringPage() {
  const firestore = useFirestore();
  const locale = useLocale();
  const searchParams = useSearchParams();
  const country = searchParams.get('country') || 'all';

  // [SC-803] SSOT INJECTION: Pulse count comes from the Central Intelligence Artery
  const { metrics, isLoading: isIntelLoading } = useStrategicIntelligence(country);

  const pulseQuery = useMemo(() => {
    if (!firestore) return null;
    let q = query(
      collection(firestore, 'trips'),
      where('status', '==', 'In-Transit'),
      orderBy('updatedAt', 'desc'),
      limit(20)
    );
    
    if (country !== 'all') {
        q = query(q, where('origin', '==', country));
    }
    
    return q;
  }, [firestore, country]);

  const { data: activeTrips, isLoading: isTripsLoading } = useCollection(pulseQuery);

  return (
    <div className="space-y-6 animate-in fade-in duration-700" dir="rtl">
      <header className="border-b pb-6">
        <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
          <Zap className="h-8 w-8 text-primary animate-pulse" />
          محرك النبض والرقابة التوثيقية
        </h1>
        <p className="text-muted-foreground text-sm mt-1">الرصد اللحظي للتدفق الميداني - وضعية الوسيط المحايد [SC-803].</p>
      </header>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="bg-primary/5 border-primary/20 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">النبض الميداني (SSOT)</CardTitle>
          </CardHeader>
          <CardContent>
            {isIntelLoading ? (
                <Skeleton className="h-10 w-12" />
            ) : (
                <div className="text-3xl font-black text-primary">{metrics.livePulse}</div>
            )}
            <p className="text-[10px] text-muted-foreground mt-1">رحلات نشطة جارية الآن في القطاع</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-xl overflow-hidden bg-card/50 backdrop-blur-md">
        <CardHeader className="bg-muted/30 border-b">
          <div className="flex items-center justify-between">
              <div className="space-y-1">
                <CardTitle className="text-lg font-black flex items-center gap-2">
                    <Activity className="h-5 w-5 text-primary" />
                    رادار الحركة المباشرة
                </CardTitle>
                <CardDescription className="text-xs">رصد الأحداث الميدانية اللحظية للأغراض التوثيقية فقط.</CardDescription>
              </div>
              <Badge variant="outline" className="bg-black text-green-500 border-green-500/20 font-mono text-[10px]">
                LIVE_FEED_ACTIVE
              </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isTripsLoading ? (
            <div className="p-12 space-y-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : activeTrips?.length === 0 ? (
            <div className="p-20 text-center text-muted-foreground flex flex-col items-center gap-3">
              <ShieldCheck className="h-12 w-12 opacity-20" />
              <p className="font-bold">الميدان هادئ حالياً. لا توجد رحلات قيد الحركة في هذا النطاق.</p>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/10">
                <TableRow>
                  <TableHead className="text-right py-4">مسار النبض</TableHead>
                  <TableHead className="text-right">الناقل المسؤول</TableHead>
                  <TableHead className="text-right">بدء الحركة</TableHead>
                  <TableHead className="text-center">الوضعية</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activeTrips?.map((trip: any) => (
                  <TableRow key={trip.id} className="hover:bg-primary/5 transition-colors border-primary/5 group">
                    <TableCell>
                        <div className="flex items-center gap-2 font-bold text-sm">
                            <MapPin className="h-3 w-3 text-primary" />
                            {trip.origin} ➝ {trip.destination}
                        </div>
                    </TableCell>
                    <TableCell>
                        <div className="flex flex-col">
                            <span className="text-xs font-bold">{trip.carrierName}</span>
                            <span className="text-[9px] text-muted-foreground font-mono opacity-50">{trip.carrierId?.slice(0,8)}...</span>
                        </div>
                    </TableCell>
                    <TableCell className="text-[10px] font-mono text-muted-foreground">
                        <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDate(trip.actualDepartureTime || trip.updatedAt, 'HH:mm - dd/MM', locale)}
                        </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-green-600/10 text-green-600 border-green-600/20 animate-pulse font-black text-[9px] px-2 h-5">
                        IN_TRANSIT
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="p-4 bg-muted/20 rounded-2xl border-2 border-dashed border-primary/10 flex items-center gap-4">
          <ShieldCheck className="h-6 w-6 text-primary/40" />
          <p className="text-[10px] text-muted-foreground leading-relaxed font-medium">
            <strong>قانون الوساطة المحايدة [SC-803]:</strong> هذا الرادار مخصص للتوثيق والرقابة السلبية فقط. لا يسمح للنظام بالتدخل اليدوي في حالات الرحلات الجارية إلا عبر "غرفة التحقيق" وبأمر سيادي خاص، لضمان استقلالية العلاقة بين الناقل والمسافر.
          </p>
      </div>
    </div>
  );
}
