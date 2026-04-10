
'use client';

import { useFirestore, useCollection, useMemoFirebase, useFunctions } from '@/firebase';
import { collection, query, orderBy, limit, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { 
    Terminal, Database, ShieldAlert, Cpu, Wrench, CheckCircle2, 
    Loader2, ShieldCheck, Lock, Eye, RotateCcw, FileText, 
    Binary, XCircle, Network, FileCode, AlertCircle
} from 'lucide-react';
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
import { cn, triggerHaptic } from '@/lib/utils';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { SovereignSystemTree } from '@/components/admin/cockpit/sovereign-system-tree';
import { ScrollArea } from '@/components/ui/scroll-area';

/**
 * @page DevCenterPage
 * @description THE REINFORCED BLACK BOX TERMINAL [SCR-2026-048 - FORENSIC HUB]
 * [SCR-048]: Injected Detailed Rupture Diagnosis & Error Hashing Visibility.
 * Protocol 16: Sterilized. Protocol 14: Forensic Injection.
 */
export default function DevCenterPage() {
  const firestore = useFirestore();
  const functions = useFunctions();
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  
  const { profile, pulseStatus, securityLevel } = useUserProfile();
  const { toast } = useToast();

  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [isTreeOpen, setIsTreeOpen] = useState(false);
  const [selectedCrash, setSelectedCrash] = useState<any>(null);
  const [resolveNote, setResolveNote] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isNetworkOffline, setIsNetworkOffline] = useState(false);

  const activeTab = searchParams.get('tab') || 'active';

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

  const crashQuery = useMemoFirebase(() => {
    if (!firestore || isNetworkOffline) return null;
    return query(collection(firestore, 'fatal_crashes'), orderBy('timestamp', 'desc'), limit(100));
  }, [firestore, isNetworkOffline]);

  const { data: crashes, isLoading } = useCollection(crashQuery);

  const activeCrashes = useMemo(() => crashes?.filter((c: any) => c.status !== 'resolved') || [], [crashes]);
  const resolvedCrashes = useMemo(() => crashes?.filter((c: any) => c.status === 'resolved') || [], [crashes]);

  const handleSelectError = (crash: any) => {
    triggerHaptic('light');
    setSelectedCrash(crash);
    setDetailDialogOpen(true);
  };

  const handleResolveSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCrash || !functions || isProcessing) return;
    
    setIsProcessing(true);
    try {
      const repairFn = httpsCallable(functions, 'repairSystemRupture');
      await repairFn({ crashId: selectedCrash.id, resolveNote });
      triggerHaptic('success');
      toast({ title: 'تم الإنفاذ والتوثيق السيادي بنجاح ✅' });
      setResolveDialogOpen(false);
      setDetailDialogOpen(false);
      setResolveNote('');
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'فشل الإنفاذ', description: error.message });
    } finally {
      setIsProcessing(false);
    }
  }, [functions, selectedCrash, resolveNote, isProcessing, toast]);

  const isCloudStable = !isNetworkOffline && pulseStatus === 'STABLE';

  return (
    <div className="space-y-6 animate-in fade-in duration-1000 p-2 md:p-4" dir="rtl">
      <header className="border-b border-primary/20 pb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3 font-mono text-foreground">
            <Terminal className="h-8 w-8 text-primary animate-pulse" />
            Black Box: Forensic Terminal
          </h1>
          <p className="text-muted-foreground text-sm mt-1">مرصد التشريح الجنائي والتعافي من الانهيارات الجزيئية [SCR-048].</p>
        </div>
        
        <div className="flex items-center gap-3">
            <Button 
                variant="outline" 
                className="h-12 px-6 rounded-2xl font-black text-sm gap-2 border-primary/40 text-primary hover:bg-primary/10 shadow-[0_0_15px_rgba(190,174,119,0.1)]"
                onClick={() => { triggerHaptic('light'); setIsTreeOpen(true); }}
            >
                <Network className="h-5 w-5" /> [ شجرة النظام ]
            </Button>

            <Badge variant="outline" className={cn(
                "font-mono bg-black px-4 py-1 uppercase tracking-widest text-[10px] gap-2",
                securityLevel === 'MASTER' ? "text-blue-400 border-blue-500/30" : "text-primary border-primary/30"
            )}>
              {securityLevel === 'MASTER' ? <ShieldCheck className="h-3 w-3 animate-pulse" /> : <Lock className="h-3 w-3" />}
              LVL: {securityLevel}
            </Badge>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-black border-emerald-500/30 overflow-hidden relative">
          <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-[10px] font-black text-emerald-500/70 uppercase">Cloud Pulse</span>
            <span className="text-xl font-mono text-emerald-500 font-black">{isCloudStable ? 'STABLE' : 'BOOTING...'}</span>
          </CardContent>
        </Card>
        <Card className="bg-black border-blue-500/30 overflow-hidden relative">
          <div className="absolute top-0 left-0 w-1 h-full bg-blue-500" />
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-[10px] font-black text-blue-500/70 uppercase">Data Artery</span>
            <span className="text-xl font-mono text-blue-500 font-black">{isNetworkOffline ? 'SEVERED' : 'SECURE'}</span>
          </CardContent>
        </Card>
        <Card className="bg-black border-red-500/30 overflow-hidden relative">
          <div className="absolute top-0 left-0 w-1 h-full bg-red-500 animate-pulse" />
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-[10px] font-black text-red-500/70 uppercase">Unique Ruptures</span>
            <span className="text-xl font-mono text-red-500 font-black">{activeCrashes.length}</span>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-2 h-14 bg-black border border-primary/20 p-1 rounded-xl mb-6">
          <TabsTrigger value="active" className="font-mono gap-2 text-sm data-[state=active]:bg-red-500/20 data-[state=active]:text-red-400">
            <ShieldAlert className="h-4 w-4" /> ACTIVE ({activeCrashes.length})
          </TabsTrigger>
          <TabsTrigger value="resolved" className="font-mono gap-2 text-sm data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" /> ARCHIVE ({resolvedCrashes.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="m-0">
          <Card className="border-red-500/20 bg-black/90 shadow-2xl overflow-hidden rounded-2xl">
            <CardContent className="p-0">
              {isLoading ? <div className="p-12"><Skeleton className="h-12 w-full bg-red-500/5" /></div> : (
                <Table>
                  <TableHeader className="bg-red-500/10">
                    <TableRow className="border-red-500/10">
                      <TableHead className="text-right text-red-500/70 font-black py-4">الإحداثيات</TableHead>
                      <TableHead className="text-right text-red-500/70 font-black">طبيعة الانهيار</TableHead>
                      <TableHead className="text-left text-red-500/70 font-black">الختم الزمني</TableHead>
                      <TableHead className="text-center text-red-500/70 font-black">التشريح</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeCrashes.map((crash: any) => (
                      <TableRow key={crash.id} className="border-red-500/5 hover:bg-red-500/10 transition-colors cursor-pointer" onClick={() => handleSelectError(crash)}>
                        <TableCell className="font-mono text-[10px] text-red-400">
                            {crash.filePath || 'Unknown'}:{crash.lineNumber || 0}
                        </TableCell>
                        <TableCell className="text-xs text-slate-300 font-bold text-right truncate max-w-[300px]">{crash.message}</TableCell>
                        <TableCell className="text-[10px] font-mono text-slate-500 text-left">{formatDate(crash.timestamp, 'HH:mm:ss', locale)}</TableCell>
                        <TableCell className="text-center">
                          <Button size="sm" variant="ghost" className="h-8 text-primary hover:bg-primary/10">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="resolved" className="m-0">
          <Card className="border-emerald-500/20 bg-black/90 shadow-2xl overflow-hidden rounded-2xl">
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-emerald-500/10">
                  <TableRow className="border-emerald-500/10">
                    <TableHead className="text-right text-emerald-500/70 font-black py-4">المسار المنفي</TableHead>
                    <TableHead className="text-right text-emerald-500/70 font-black">الإصلاح السيادي</TableHead>
                    <TableHead className="text-left text-emerald-500/70 font-black">توقيت الختم</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {resolvedCrashes.map((crash: any) => (
                    <TableRow key={crash.id} className="border-emerald-500/5 opacity-80 cursor-pointer" onClick={() => handleSelectError(crash)}>
                      <TableCell className="font-mono text-[10px] text-slate-500 text-right line-through">{crash.filePath}</TableCell>
                      <TableCell className="text-xs text-emerald-300 font-bold text-right">{crash.resolveNote}</TableCell>
                      <TableCell className="text-[10px] font-mono text-emerald-500 text-left">{formatDate(crash.resolvedAt, 'dd/MM HH:mm', locale)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* RUPTURE DETAIL DIALOG */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-3xl bg-zinc-950 border-2 border-red-500/30 p-0 overflow-hidden rounded-[2.5rem] shadow-[0_0_50px_rgba(239,68,68,0.1)]">
          {selectedCrash && (
            <div className="flex flex-col h-[80vh]" dir="rtl">
              <div className="p-6 bg-red-500/10 border-b border-white/5 flex justify-between items-center">
                <div className="flex items-center gap-3 text-red-500">
                  <AlertCircle className="h-6 w-6 animate-pulse" />
                  <div>
                    <h2 className="text-xl font-black italic uppercase tracking-tighter">Forensic Audit</h2>
                    <p className="text-[10px] font-mono text-red-400 opacity-70">HASH: {selectedCrash.errorHash || 'N/A'}</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setDetailDialogOpen(false)} className="text-slate-500"><XCircle /></Button>
              </div>

              <ScrollArea className="flex-1 p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10 space-y-1">
                    <p className="text-[10px] font-black text-slate-500 uppercase">File Path</p>
                    <p className="text-sm font-mono text-primary truncate" dir="ltr">{selectedCrash.filePath}</p>
                  </div>
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10 space-y-1">
                    <p className="text-[10px] font-black text-slate-500 uppercase">Line Number</p>
                    <p className="text-sm font-mono text-primary">{selectedCrash.lineNumber}</p>
                  </div>
                </div>

                <div className="p-4 bg-red-500/5 border border-red-500/20 rounded-2xl">
                  <p className="text-[10px] font-black text-red-400 uppercase mb-2">Error Message</p>
                  <p className="text-sm font-bold text-white leading-relaxed">{selectedCrash.message}</p>
                </div>

                <div className="p-4 bg-black rounded-2xl border border-white/10 shadow-inner">
                  <p className="text-[10px] font-black text-slate-500 uppercase mb-3 flex items-center gap-2">
                    <FileCode className="h-3 w-3" /> Stack Trace Analysis
                  </p>
                  <pre className="text-[10px] font-mono text-slate-400 overflow-x-auto p-2 bg-zinc-900/50 rounded-xl leading-relaxed ltr" dir="ltr">
                    {selectedCrash.stack}
                  </pre>
                </div>
              </ScrollArea>

              {selectedCrash.status === 'active' && (
                <div className="p-6 bg-zinc-900 border-t border-white/5">
                  <Button className="w-full h-14 bg-red-600 hover:bg-red-700 text-white font-black text-lg gap-2 rounded-2xl shadow-xl" onClick={() => setResolveDialogOpen(true)}>
                    <Wrench className="h-5 w-5" /> بدء عملية الصيانة السيادية
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* RESOLUTION DIALOG */}
      <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
        <DialogContent className="sm:max-w-md bg-black border-2 border-primary/30 rounded-[2rem]" dir="rtl">
          <form onSubmit={handleResolveSubmit}>
            <DialogHeader className="text-right">
              <DialogTitle className="text-xl font-black text-primary font-mono flex items-center gap-2"><Wrench className="h-5 w-5" /> Execute Atomic Repair</DialogTitle>
              <DialogDescription className="text-xs">توثيق الحل في السجل التاريخي وإغلاق الصدع.</DialogDescription>
            </DialogHeader>
            <div className="py-6 space-y-4">
              <div className="space-y-2">
                <Label className="text-xs font-black text-slate-300 block uppercase">ملاحظة الصيانة (إجباري)</Label>
                <Input required placeholder="أدخل تفاصيل الترقيع..." value={resolveNote} onChange={e => setResolveNote(e.target.value)} className="bg-white/5 border-white/10 text-white font-mono h-12 text-right" />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={isProcessing || !resolveNote} className="w-full font-black tracking-widest uppercase py-6 rounded-xl">
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : "Commit Resolution"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isTreeOpen} onOpenChange={setIsTreeOpen}>
          <DialogContent className="max-w-[95vw] h-[90vh] bg-black/95 border-2 border-primary/30 p-0 overflow-hidden rounded-[3rem] shadow-[0_0_50px_rgba(190,174,119,0.2)]">
              <DialogHeader className="p-8 border-b border-white/10 bg-primary/5 flex flex-row items-center justify-between">
                  <div className="flex items-center gap-4">
                      <div className="p-4 bg-primary text-black rounded-2xl shadow-lg"><Binary className="h-8 w-8" /></div>
                      <div className="text-right">
                          <DialogTitle className="text-3xl font-black tracking-tighter text-white italic uppercase">شجرة النظام</DialogTitle>
                          <DialogDescription className="text-xs font-bold text-primary/70 uppercase tracking-widest mt-1">Sovereign DNA & Protocol Mapping v2.1</DialogDescription>
                      </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setIsTreeOpen(false)} className="text-primary hover:bg-primary/10 rounded-full h-12 w-12"><XCircle className="h-8 w-8" /></Button>
              </DialogHeader>
              <div className="flex-1 overflow-hidden p-8">
                  <SovereignSystemTree />
              </div>
          </DialogContent>
      </Dialog>
    </div>
  );
}
