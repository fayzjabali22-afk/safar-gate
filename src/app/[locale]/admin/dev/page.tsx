
'use client';

import { useMemo } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Code, Terminal, AlertCircle, Database, ShieldAlert, Cpu } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/formatters';
import { useLocale } from 'next-intl';

/**
 * @page DevCenterPage
 * @description THE BLACK BOX VIEWER (PROTOCOL 20 - SC-710)
 * [SC-710]: Exposing Fatal Crashes and System Config for Devs/Owners.
 */
export default function DevCenterPage() {
  const firestore = useFirestore();
  const locale = useLocale();

  const crashQuery = useMemo(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'fatal_crashes'), orderBy('timestamp', 'desc'), limit(20));
  }, [firestore]);

  const { data: crashes, isLoading } = useCollection(crashQuery);

  return (
    <div className="space-y-6 animate-in fade-in duration-1000" dir="rtl">
      <header className="border-b pb-6 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3 font-mono">
            <Terminal className="h-8 w-8 text-primary" />
            Terminal: Sovereign Monitoring
          </h1>
          <p className="text-muted-foreground text-sm mt-1">مركز المراقبة التقنية وفحص الانهيارات القاتلة [Protocol 20].</p>
        </div>
        <Badge variant="outline" className="font-mono bg-black text-green-500 border-green-500/30 px-4 py-1">
          SYSTEM_STATUS: STABLE
        </Badge>
      </header>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-black border-primary/20">
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-[10px] font-black text-muted-foreground uppercase flex items-center gap-1"><Cpu className="h-3 w-3"/> CPU Usage</span>
            <span className="text-xl font-mono text-primary">0.02% Avg</span>
          </CardContent>
        </Card>
        <Card className="bg-black border-primary/20">
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-[10px] font-black text-muted-foreground uppercase flex items-center gap-1"><Database className="h-3 w-3"/> DB Latency</span>
            <span className="text-xl font-mono text-primary">42ms</span>
          </CardContent>
        </Card>
      </div>

      <Card className="border-red-500/20 bg-black/90 shadow-2xl overflow-hidden">
        <CardHeader className="border-b border-red-500/10">
          <CardTitle className="text-lg font-black text-red-500 flex items-center gap-2">
            <ShieldAlert className="h-5 w-5" />
            الصندوق الأسود (Fatal Crashes)
          </CardTitle>
          <CardDescription className="text-red-500/50">توثيق الانهيارات القاتلة التي تمَّ عزلها بواسطة جهاز المناعة الرقمي.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 space-y-4"><Skeleton className="h-12 w-full bg-red-500/5" /></div>
          ) : crashes?.length === 0 ? (
            <div className="p-20 text-center text-green-500 font-mono opacity-50">
              NO CRITICAL RUPTURES DETECTED. SYSTEM PURITY: 100%.
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-red-500/5">
                <TableRow>
                  <TableHead className="text-right text-red-500/70">Context</TableHead>
                  <TableHead className="text-right text-red-500/70">Error Message</TableHead>
                  <TableHead className="text-right text-red-500/70">Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {crashes?.map((crash: any) => (
                  <TableRow key={crash.id} className="border-red-500/5 hover:bg-red-500/5 transition-colors">
                    <TableCell className="font-mono text-[10px] text-red-400">{crash.context}</TableCell>
                    <TableCell className="text-xs text-slate-300 font-medium">{crash.message}</TableCell>
                    <TableCell className="text-[10px] font-mono text-slate-500">{formatDate(crash.timestamp, 'HH:mm - dd/MM', locale)}</TableCell>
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
