'use client';

import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit, doc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Terminal, Database, ShieldAlert, Cpu, Wrench, CheckCircle2, Loader2, WifiOff, ShieldCheck, Lock } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/formatters';
import { useLocale } from 'next-intl';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useUserProfile } from '@/hooks/use-user-profile';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { triggerHaptic } from '@/lib/utils';

/**
 * @page DevCenterPage
 * @description THE REINFORCED BLACK BOX TERMINAL (UPGRADED - SC-806 V4.7 - RE-COUNT)
 * [SC-806 V4.7]: Reactive In-Memory Counters & Tactical Navigation.
 * Protocol 16: Sterilized. Protocol 88: Eradicated getCountFromServer for $0 Reads.
 */
export default function DevCenterPage() {
  const firestore = useFirestore();
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  
  const { profile, pulseStatus, securityLevel } = useUserProfile();
  const { toast } = useToast();

  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [selectedCrash, setSelectedCrash] = useState<any>(null);
  const [resolveNote, setResolveNote] = useState('');
  const [isResolving, setIsResolving] = useState(false);
  const [isNetworkOffline, setIsNetworkOffline] = useState(false);

  const activeTab = searchParams.get('tab') || 'active';

  // [PROTOCOL 55]: Arterial Context Persistence
  const handleTabChange = useCallback((val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', val);
    router.replace(`${pathname}?${params.toString()}`);
  }, [router, pathname, searchParams]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsNetworkOffline(!navigator.onLine);
    const handleOnline = () => setIsNetworkOffline(false);
    const handleOffline = () => setIsNetworkOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // [PROTOCOL 88]: Single Artery Query
  const crashQuery = useMemoFirebase(() => {
    if (!firestore || isNetworkOffline) return null;
    return query(collection(firestore, 'fatal_crashes'), orderBy('timestamp', 'desc'), limit(100));
  }, [firestore, isNetworkOffline]);

  const { data: crashes, isLoading } = useCollection(crashQuery);

  // [SSOT]: Reactive Logic Aggregation (Replaces separate fetchStats)
  const activeCrashes = useMemo(() => crashes?.filter((c: any) => c.status !== 'resolved') || [], [crashes]);
  const resolvedCrashes = useMemo(() => crashes?.filter((c: any) => c.status === 'resolved') || [], [crashes]);
  const totalCount = crashes?.length || 0;

  const handleResolveSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || !selectedCrash || !profile || isResolving) return;
    
    setIsResolving(true);
    try {
      const crashRef = doc(firestore, 'fatal_crashes', selectedCrash.id);
      await updateDoc(crashRef, {
        status: 'resolved',
        resolveNote: resolveNote,
        resolvedAt: serverTimestamp(),
        resolvedBy: profile.email || 'SYSTEM'
      });

      await addDoc(collection(firestore, 'admin_logs'), {
        action: 'SYSTEM_REPAIR',
        reason: `تم إغلاق العطل [${selectedCrash.context || 'Unknown Kernel'}]. ملاحظة المبرمج: ${resolveNote}`,
        targetUserId: 'SYSTEM_KERNEL',
        adminId: profile.id || 'admin',
        adminEmail: profile.email || 'developer@safar.com',
        timestamp: serverTimestamp(),
        snapshot: { crashId: selectedCrash.id, severity: selectedCrash.severity || 'FATAL' }
      });

      toast({ title: 'تم توثيق الإصلاح سيادياً ✅' });
      setResolveDialogOpen(false);
      setResolveNote('');
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'فشل التوثيق', description: error.message });
    } finally {
      setIsResolving(false);
    }
  }, [firestore, selectedCrash, profile, resolveNote, isResolving, toast]);

  const openResolveDialog = (crash: any) => {
    setSelectedCrash(crash);
    setResolveNote('');
    setResolveDialogOpen(true);
  };

  const isCloudStable = !isNetworkOffline && pulseStatus === 'STABLE';
  const isCloudBooting = !isNetworkOffline && (pulseStatus === 'BOOTING' || pulseStatus === 'IDENTIFIED');
  const pulseColor = (isNetworkOffline || pulseStatus === 'ERR_RUPTURE') ? 'red' : isCloudBooting ? 'amber' : 'emerald';

  return (
    <div className="space-y-6 animate-in fade-in duration-1000 p-2 md:p-4" dir="rtl">
      <header className="border-b border-primary/20 pb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3 font-mono text-foreground">
            <Terminal className="h-8 w-8 text-primary animate-pulse" />
            Terminal: Sovereign Monitoring
          </h1>
          <p className="text-muted-foreground text-sm mt-1">مركز الرصد الاستخباراتي ودورة حياة الأعطال [SCR-806 V4.7].</p>
        </div>
        
        <div className="flex items-center gap-2">
            <Badge variant="outline" className={cn(
                "font-mono bg-black px-4 py-1 uppercase tracking-widest text-[10px] gap-2",
                securityLevel === 'MASTER' ? "text-blue-400 border-blue-500/30 shadow-[0_0_10px_rgba(96,165,250,0.2)]" :
                securityLevel === 'ADMIN' ? "text-primary border-primary/30" : "text-slate-400 border-slate-500/30"
            )}>
              {securityLevel === 'MASTER' ? <ShieldCheck className="h-3 w-3 animate-pulse" /> : <Lock className="h-3 w-3" />}
              SECURITY_LEVEL: {securityLevel}
            </Badge>
            <Badge variant="outline" className={cn(
                "font-mono bg-black px-4 py-1 uppercase tracking-widest text-[10px]",
                pulseColor === 'emerald' ? "text-emerald-500 border-emerald-500/30" :
                pulseColor === 'amber' ? "text-amber-500 border-amber-500/30" : "text-red-500 border-red-500/30"
            )}>
              ● PULSE: {isCloudStable ? 'STABLE' : isCloudBooting ? 'BOOTING' : 'OFFLINE'}
            </Badge>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className={cn("bg-black overflow-hidden relative border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.1)]", pulseColor !== 'emerald' && "opacity-50")}>
          <div className={cn("absolute top-0 left-0 w-1 h-full bg-emerald-500", pulseColor !== 'emerald' && "bg-slate-50")} />
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-[10px] font-black text-emerald-500/70 uppercase flex items-center gap-1"><Cpu className="h-3 w-3"/> Cloud Core Engine</span>
            <span className="text-xl font-mono text-emerald-500 font-black">{isNetworkOffline ? 'OFFLINE' : isCloudStable ? 'ONLINE' : 'BOOTING...'}</span>
          </CardContent>
        </Card>
        
        <Card className="bg-black border-blue-500/30 overflow-hidden relative">
          <div className="absolute top-0 left-0 w-1 h-full bg-blue-500" />
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-[10px] font-black text-blue-500/70 uppercase flex items-center gap-1"><Database className="h-3 w-3"/> Firebase Link</span>
            <span className="text-xl font-mono text-blue-500 font-black">{isNetworkOffline ? 'SEVERED' : 'SECURE'}</span>
          </CardContent>
        </Card>

        {/* [SC-806 V4.7]: REACTIVE RUPTURE CARD WITH TACTICAL JUMP */}
        <Card 
          className={cn(
            "bg-black border-red-500/30 overflow-hidden relative transition-all duration-300 group",
            activeCrashes.length > 0 ? "cursor-pointer hover:border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.1)] hover:shadow-[0_0_25px_rgba(239,68,68,0.3)]" : ""
          )}
          onClick={() => {
            if (activeCrashes.length > 0) {
              triggerHaptic('heavy');
              handleTabChange('active');
            }
          }}
        >
          <div className={cn("absolute top-0 left-0 w-1 h-full bg-red-500", activeCrashes.length > 0 && "animate-pulse")} />
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-[10px] font-black text-red-500/70 uppercase flex items-center gap-1">
              <ShieldAlert className={cn("h-3 w-3", activeCrashes.length > 0 && "animate-bounce")} /> 
              Recorded Ruptures
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-mono text-red-500 font-black">
                {isNetworkOffline ? '--' : activeCrashes.length}
              </span>
              <span className="text-[10px] font-mono text-slate-500 uppercase">
                / {isNetworkOffline ? '--' : totalCount} Total
              </span>
            </div>
            {activeCrashes.length > 0 && !isNetworkOffline && (
              <span className="text-[8px] font-black text-red-400 uppercase tracking-tighter animate-pulse">Critical Intervention Required</span>
            )}
          </CardContent>
        </Card>
      </div>

      {isNetworkOffline ? (
        <Card className="border-red-500/50 bg-red-500/10 p-12 text-center animate-pulse">
           <WifiOff className="h-12 w-12 text-red-500 mx-auto mb-4" />
           <h3 className="text-red-500 font-black text-xl font-mono uppercase tracking-widest">Connection Severed</h3>
           <p className="text-red-400/70 text-xs font-bold mt-2">فقدان الاتصال الفيزيائي بالشبكة. النخاع السحابي خارج التغطية مؤقتاً.</p>
        </Card>
      ) : (
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-14 bg-black border border-primary/20 p-1 rounded-xl mb-6">
            <TabsTrigger value="active" className="font-mono gap-2 text-sm data-[state=active]:bg-red-500/20 data-[state=active]:text-red-400 transition-all text-muted-foreground">
              <ShieldAlert className="h-4 w-4" /> ACTIVE RUPTURES ({activeCrashes.length})
            </TabsTrigger>
            <TabsTrigger value="resolved" className="font-mono gap-2 text-sm data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-400 transition-all text-muted-foreground">
              <CheckCircle2 className="h-4 w-4" /> RESOLVED ARCHIVE ({resolvedCrashes.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="m-0">
            <Card className="border-red-500/20 bg-black/90 shadow-2xl overflow-hidden rounded-2xl">
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="p-12 space-y-4"><Skeleton className="h-12 w-full bg-red-500/5" /></div>
                ) : activeCrashes.length === 0 ? (
                  <div className="p-20 text-center text-emerald-500 font-mono opacity-50 font-black">NO ACTIVE RUPTURES.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-red-500/10 sticky top-0 z-10">
                        <TableRow className="border-red-500/10">
                          <TableHead className="text-right text-red-500/70 font-black py-4">السياق الجنائي</TableHead>
                          <TableHead className="text-right text-red-500/70 font-black">البيانات الفنية</TableHead>
                          <TableHead className="text-left text-red-500/70 font-black">التوقيت</TableHead>
                          <TableHead className="text-center text-red-500/70 font-black w-[100px]">العمليات</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {activeCrashes.map((crash: any) => (
                          <TableRow key={crash.id} className="border-red-500/5 hover:bg-red-500/10 transition-colors">
                            <TableCell className="font-mono text-[10px] text-red-400 align-top pt-4">
                              <div className="flex flex-col gap-2 text-right">
                                <span className="font-bold tracking-tight">{crash.context}</span>
                                <div className="flex gap-1 justify-end">
                                  <Badge variant="outline" className="text-[8px] h-4 bg-black border-red-500/50 text-red-400 uppercase">{crash.severity || 'FATAL'}</Badge>
                                  <Badge variant="outline" className="text-[8px] h-4 bg-black border-blue-500/50 text-blue-400 uppercase">{crash.category || 'LOGIC'}</Badge>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-xs text-slate-300 font-medium align-top pt-4 text-right leading-relaxed">{crash.message}</TableCell>
                            <TableCell className="text-[10px] font-mono text-slate-500 align-top pt-4 whitespace-nowrap text-left">
                              <span className="text-foreground font-bold">{formatDate(crash.timestamp, 'HH:mm:ss', locale)}</span><br/>
                              <span className="text-[8px] opacity-50">{formatDate(crash.timestamp, 'dd/MM', locale)}</span>
                            </TableCell>
                            <TableCell className="align-top pt-4 text-center">
                              <Button size="sm" variant="outline" className="h-8 w-full bg-black border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/20 font-black text-[10px] gap-1" onClick={() => openResolveDialog(crash)}>
                                <Wrench className="h-3 w-3" /> صيانة
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="resolved" className="m-0">
            <Card className="border-emerald-500/20 bg-black/90 shadow-2xl overflow-hidden rounded-2xl">
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="p-12 space-y-4"><Skeleton className="h-12 w-full bg-emerald-500/5" /></div>
                ) : resolvedCrashes.length === 0 ? (
                  <div className="p-20 text-center text-emerald-500 font-mono opacity-50 font-black">NO RESOLVED ARCHIVES.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-emerald-500/10 sticky top-0 z-10">
                        <TableRow className="border-emerald-500/10">
                          <TableHead className="text-right text-emerald-500/70 font-black py-4">السياق المصلح</TableHead>
                          <TableHead className="text-right text-emerald-500/70 font-black">ملاحظة الصيانة</TableHead>
                          <TableHead className="text-left text-emerald-500/70 font-black">توقيت الإغلاق</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {resolvedCrashes.map((crash: any) => (
                          <TableRow key={crash.id} className="border-emerald-500/5 hover:bg-emerald-500/10 transition-colors opacity-70">
                            <TableCell className="font-mono text-[10px] text-red-400 align-top pt-4 text-right">
                              <span className="line-through opacity-50">{crash.context}</span>
                            </TableCell>
                            <TableCell className="text-xs text-slate-300 font-medium align-top pt-4 text-right">
                              <span className="text-emerald-300 font-bold block mb-1">🛠️ {crash.resolveNote}</span>
                              <span className="text-[9px] font-mono text-slate-500">By: {crash.resolvedBy}</span>
                            </TableCell>
                            <TableCell className="text-[10px] font-mono text-slate-500 align-top pt-4 whitespace-nowrap text-left">
                              <span className="text-emerald-500">{formatDate(crash.resolvedAt, 'HH:mm - dd/MM', locale)}</span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
        <DialogContent className="sm:max-w-md bg-black border-2 border-primary/30" dir="rtl">
          <form onSubmit={handleResolveSubmit}>
            <DialogHeader className="text-right border-b border-white/10 pb-4">
              <DialogTitle className="text-xl font-black text-primary font-mono flex items-center gap-2"><Wrench className="h-5 w-5" /> Execute Repair Protocol</DialogTitle>
              <DialogDescription className="text-xs font-mono text-muted-foreground mt-2 text-right">سيتم إغلاق العطل وتوثيقه في ديوان العدالة فوراً.</DialogDescription>
            </DialogHeader>
            <div className="py-6 space-y-4 text-right">
              <div className="bg-red-500/10 p-3 rounded border border-red-500/20 text-[10px] font-mono text-red-400">TARGET: {selectedCrash?.context}</div>
              <div className="space-y-2">
                <Label className="text-xs font-black text-slate-300 block">ملاحظة الصيانة (إلزامي)</Label>
                <Input required autoFocus placeholder="أدخل تفاصيل الترقيع..." value={resolveNote} onChange={e => setResolveNote(e.target.value)} className="bg-white/5 border-white/10 text-white font-mono h-12 text-right" />
              </div>
            </div>
            <DialogFooter className="border-t border-white/10 pt-4">
              <Button type="submit" disabled={isResolving || !resolveNote} className="w-full font-black tracking-widest uppercase py-6 shadow-lg shadow-primary/10">
                {isResolving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm Resolution & Log to Judicial Hub"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}