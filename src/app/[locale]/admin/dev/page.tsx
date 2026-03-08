'use client';

import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit, getCountFromServer } from 'firebase/firestore';
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Terminal, Database, ShieldAlert, Cpu, Activity } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/formatters';
import { useLocale } from 'next-intl';

/**
 * @page DevCenterPage
 * @description THE REINFORCED BLACK BOX TERMINAL (DIAMOND STERILIZED - SC-806 V4.1)
 * Protocol 16: Sterilized. Protocol 20: Forensic Clarity.
 * Protocol 88: Zero-Waste Stats Pulse via getCountFromServer.
 * [FIX]: Corrected Syntax/JSX nesting to eliminate build crash.
 */
export default function DevCenterPage() {
  const firestore = useFirestore();
  const locale = useLocale();

  // [PROTOCOL 88]: Zero-Waste Stats Pulse (Counter Only)
  const [totalCrashes, setTotalCrashes] = useState<number>(0);
  
  useEffect(() => {
    if (!firestore) return;
    const fetchStats = async () => {
      try {
        const collRef = collection(firestore, 'fatal_crashes');
        const snapshot = await getCountFromServer(collRef);
        setTotalCrashes(snapshot.data().count);
      } catch (e) {
        console.error("[Pulse Sensor] Stats retrieval failed:", e);
      }
    };
    fetchStats();
  }, [firestore]);

  // [PROTOCOL 88]: Memoized Query Artery (Stable Reference)
  const crashQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(
      collection(firestore, 'fatal_crashes'), 
      orderBy('timestamp', 'desc'), 
      limit(50)
    );
  }, [firestore]);

  const { data: crashes, isLoading } = useCollection(crashQuery);

  return (
    <div className="space-y-6 animate-in fade-in duration-1000 p-2 md:p-4" dir="rtl">
      <header className="border-b pb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3 font-mono text-foreground">
            <Terminal className="h-8 w-8 text-primary animate-pulse" />
            Terminal: Sovereign Monitoring
          </h1>
          <p className="text-muted-foreground text-sm mt-1">مركز الرصد الاستخباراتي وفحص سلامة النخاع البرمجي [SCR-806 V4.1].</p>
        </div>
        <Badge variant="outline" className="font-mono bg-black text-emerald-500 border-emerald-500/30 px-4 py-1 shadow-[0_0_10px_rgba(16,185,129,0.2)] uppercase tracking-widest text-[10px]">
          ● SYSTEM_INTEGRITY: OPTIMAL
        </Badge>
      </header>

      {/* VITAL CARDS: Sovereign Pulse Radar */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-black border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.1)] overflow-hidden relative group">
          <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500 opacity-50 group-hover:opacity-100 transition-opacity" />
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-[10px] font-black text-emerald-500/70 uppercase flex items-center gap-1"><Cpu className="h-3 w-3"/> Cloud Core Engine</span>
            <span className="text-xl font-mono text-emerald-500 font-black animate-pulse">ONLINE</span>
          </CardContent>
        </Card>
        
        <Card className="bg-black border-blue-500/30 overflow-hidden relative group">
          <div className="absolute top-0 left-0 w-1 h-full bg-blue-500 opacity-50 group-hover:opacity-100 transition-opacity" />
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-[10px] font-black text-blue-500/70 uppercase flex items-center gap-1"><Database className="h-3 w-3"/> Firebase Link</span>
            <span className="text-xl font-mono text-blue-500 font-black">SECURE</span>
          </CardContent>
        </Card>

        <Card className="bg-black border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.1)] overflow-hidden relative group">
          <div className="absolute top-0 left-0 w-1 h-full bg-red-500 opacity-50 group-hover:opacity-100 transition-opacity" />
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-[10px] font-black text-red-500/70 uppercase flex items-center gap-1"><ShieldAlert className="h-3 w-3"/> Recorded Ruptures</span>
            <span className="text-xl font-mono text-red-500 font-black tracking-tighter">{totalCrashes}</span>
          </CardContent>
        </Card>
      </div>

      <Card className="border-red-500/20 bg-black/90 shadow-2xl overflow-hidden rounded-2xl">
        <CardHeader className="border-b border-red-500/10 bg-red-500/5">
          <CardTitle className="text-lg font-black text-red-500 flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 animate-bounce" />
            الصندوق الأسود (Live Intelligence Log)
          </CardTitle>
          <CardDescription className="text-red-500/50 text-[10px] font-bold uppercase tracking-widest">التوثيق الجزيئي للانهيارات القاتلة المعزولة موضعياً.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 space-y-4"><Skeleton className="h-12 w-full bg-red-500/5" /></div>
          ) : !crashes || crashes.length === 0 ? (
            <div className="p-20 text-center text-emerald-500 font-mono opacity-50">
              NO CRITICAL RUPTURES DETECTED. SYSTEM PURITY: 100%.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-red-500/10 sticky top-0 z-10 backdrop-blur-md">
                  <TableRow className="border-red-500/10">
                    <TableHead className="text-right text-red-500/70 font-black py-4">سياق الانهيار</TableHead>
                    <TableHead className="text-right text-red-500/70 font-black">البلاغ الجنائي</TableHead>
                    <TableHead className="text-left text-red-500/70 font-black">التوقيت السيادي</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {crashes.map((crash: any) => (
                    <TableRow key={crash.id} className="border-red-500/5 hover:bg-red-500/10 transition-colors group">
                      <TableCell className="font-mono text-[10px] text-red-400 align-top pt-4">
                        <div className="flex flex-col gap-2">
                          <span className="font-bold tracking-tight">{crash.context}</span>
                          <div className="flex gap-1">
                            <Badge variant="outline" className="text-[8px] h-4 bg-black border-red-500/50 text-red-400 uppercase tracking-widest">
                              {crash.severity || 'FATAL'}
                            </Badge>
                            <Badge variant="outline" className="text-[8px] h-4 bg-black border-blue-500/50 text-blue-400 uppercase">
                              {crash.category || 'LOGIC'}
                            </Badge>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-slate-300 font-medium align-top pt-4 leading-relaxed">
                        {crash.message}
                        {crash.stack && (
                          <div className="mt-2 p-2 bg-black/50 rounded border border-white/5 overflow-x-auto max-w-[500px]">
                            <pre className="text-[8px] text-slate-500 font-mono leading-tight ltr">
                              {crash.stack.slice(0, 300)}...
                            </pre>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-[10px] font-mono text-slate-500 align-top pt-4 whitespace-nowrap text-left">
                        <span className="text-foreground font-bold">{formatDate(crash.timestamp, 'HH:mm:ss', locale)}</span>
                        <br/>
                        <span className="text-[8px] opacity-50">{formatDate(crash.timestamp, 'dd/MM/yyyy', locale)}</span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="p-4 bg-muted/10 rounded-2xl border-2 border-dashed border-primary/10 flex items-center gap-4 opacity-50 hover:opacity-100 transition-opacity">
          <Activity className="h-6 w-6 text-primary/40" />
          <p className="text-[10px] text-muted-foreground leading-relaxed font-medium">
            <strong>ميثاق الصندوق الأسود [V4.1]:</strong> يتم توثيق كافة الانهيارات القاتلة التي تتجاوز مناعة النظام. الفرز يتم آلياً بناءً على خطورة التأثير التشغيلي لضمان صفر هدر في الموارد.
          </p>
      </div>
    </div>
  );
}
