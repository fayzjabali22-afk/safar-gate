'use client';

import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit, doc, writeBatch, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Terminal, Database, ShieldAlert, Cpu, Wrench, CheckCircle2, Loader2, WifiOff, ShieldCheck, Lock, Eye, RotateCcw, FileText, History } from 'lucide-react';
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
 * @description THE REINFORCED BLACK BOX TERMINAL (UPGRADED - SC-806 V4.8 - ATOMIC ARCHIVE)
 * [SC-806 V4.8]: Injected Atomic Resolution (writeBatch) & Archive Detail View.
 * Protocol 16: Sterilized. Protocol 88: Zero Redundant Reads (In-memory Count).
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
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedCrash, setSelectedCrash] = useState<any>(null);
  const [resolveNote, setResolveNote] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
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

  // [PROTOCOL 88]: Single Artery Query (Fed both tabs)
  const crashQuery = useMemoFirebase(() => {
    if (!firestore || isNetworkOffline) return null;
    return query(collection(firestore, 'fatal_crashes'), orderBy('timestamp', 'desc'), limit(100));
  }, [firestore, isNetworkOffline]);

  const { data: crashes, isLoading } = useCollection(crashQuery);

  // [SSOT]: Reactive In-Memory Filtering
  const activeCrashes = useMemo(() => crashes?.filter((c: any) => c.status !== 'resolved') || [], [crashes]);
  const resolvedCrashes = useMemo(() => crashes?.filter((c: any) => c.status === 'resolved') || [], [crashes]);
  const totalCount = crashes?.length || 0;

  // [SCR-806 V4.8]: ATOMIC RESOLUTION (writeBatch Enforcement)
  const handleResolveSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || !selectedCrash || !profile || isProcessing) return;
    
    setIsProcessing(true);
    try {
      const batch = writeBatch(firestore);
      const crashRef = doc(firestore, 'fatal_crashes', selectedCrash.id);
      const logRef = doc(collection(firestore, 'admin_logs'));

      // Update Black Box Genome
      batch.update(crashRef, {
        status: 'resolved',
        resolveNote: resolveNote,
        resolvedAt: serverTimestamp(),
        resolvedBy: profile.email || 'SYSTEM'
      });

      // Judicial Fusion: Log to Admin Logs
      batch.set(logRef, {
        action: 'SYSTEM_REPAIR',
        reason: `تم إغلاق العطل [${selectedCrash.context || 'Unknown Kernel'}]. ملاحظة المبرمج: ${resolveNote}`,
        targetUserId: 'SYSTEM_KERNEL',
        adminId: profile.id || 'admin',
        adminEmail: profile.email || 'developer@safar.com',
        timestamp: serverTimestamp(),
        snapshot: { crashId: selectedCrash.id, severity: selectedCrash.severity || 'FATAL' }
      });

      await batch.commit();

      toast({ title: 'تم التوثيق السيادي الذري ✅' });
      setResolveDialogOpen(false);
      setResolveNote('');
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'فشل التوثيق', description: error.message });
    } finally {
      setIsProcessing(false);
    }
  }, [firestore, selectedCrash, profile, resolveNote, isProcessing, toast]);

  // [SCR-806 V4.8]: RE-OPEN LOGIC
  const handleReopen = async (crashId: string) => {
    if (!firestore || !profile || isProcessing) return;
    setIsProcessing(true);
    try {
      const crashRef = doc(firestore, 'fatal_crashes', crashId);
      await updateDoc(crashRef, {
        status: 'active',
        reopenedAt: serverTimestamp(),
        reopenedBy: profile.email || 'SYSTEM'
      });
      toast({ title: 'تم إعادة فتح العطل للمراقبة 🔓' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'فشل الإجراء', description: error.message });
    } finally {
      setIsProcessing(false);
    }
  };

  const openResolveDialog = (crash: any) => {
    setSelectedCrash(crash);
    setResolveNote('');
    setResolveDialogOpen(true);
  };

  const openDetailDialog = (crash: any) => {
    setSelectedCrash(crash);
    setDetailDialogOpen(true);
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
          <p className="text-muted-foreground text-sm mt-1">مركز الرصد الاستخباراتي ودورة حياة الأعطال [SCR-806 V4.8].</p>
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
                {activeCrashes.length}
              </span>
              <span className="text-[10px] font-mono text-slate-500 uppercase">
                / {totalCount} Total
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {!isNetworkOffline && (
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
                  <div className="p-20 text-center text-emerald-500 font-mono opacity-50 font-black uppercase tracking-widest animate-pulse">System Integrity Verified.</div>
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
                            <TableCell className="text-xs text-slate-300 font-medium align-top pt-4 text-right leading-relaxed line-clamp-2 max-w-[300px]">{crash.message}</TableCell>
                            <TableCell className="text-[10px] font-mono text-slate-500 align-top pt-4 whitespace-nowrap text-left">
                              <span className="text-foreground font-bold">{formatDate(crash.timestamp, 'HH:mm:ss', locale)}</span>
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
                  <div className="p-20 text-center text-emerald-500 font-mono opacity-50 font-black uppercase">No Resolved Archives.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-emerald-500/10 sticky top-0 z-10">
                        <TableRow className="border-emerald-500/10">
                          <TableHead className="text-right text-emerald-500/70 font-black py-4">السياق المصلح</TableHead>
                          <TableHead className="text-right text-emerald-500/70 font-black">ملاحظة الصيانة (SSOT)</TableHead>
                          <TableHead className="text-left text-emerald-500/70 font-black w-[150px]">توقيت الإغلاق</TableHead>
                          <TableHead className="text-center text-emerald-500/70 font-black w-[150px]">العمليات</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {resolvedCrashes.map((crash: any) => (
                          <TableRow key={crash.id} className="border-emerald-500/5 hover:bg-emerald-500/10 transition-colors opacity-80 group">
                            <TableCell className="font-mono text-[10px] text-red-400 align-top pt-4 text-right">
                              <span className="line-through opacity-50">{crash.context}</span>
                            </TableCell>
                            <TableCell className="text-xs text-slate-300 font-medium align-top pt-4 text-right">
                              <span className="text-emerald-300 font-bold block mb-1">🛠️ {crash.resolveNote}</span>
                              <span className="text-[9px] font-mono text-slate-500 uppercase tracking-tighter">By: {crash.resolvedBy}</span>
                            </TableCell>
                            <TableCell className="text-[10px] font-mono text-slate-500 align-top pt-4 whitespace-nowrap text-left">
                              <span className="text-emerald-500 font-bold">{formatDate(crash.resolvedAt, 'HH:mm - dd/MM', locale)}</span>
                            </TableCell>
                            <TableCell className="align-top pt-4 text-center">
                                <div className="flex gap-1 justify-center">
                                    <Button size="sm" variant="ghost" className="h-8 bg-white/5 hover:bg-white/10 text-white font-black text-[10px] gap-1 px-3" onClick={() => openDetailDialog(crash)}>
                                        <Eye className="h-3 w-3" /> تفاصيل
                                    </Button>
                                    <Button size="sm" variant="ghost" className="h-8 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-black text-[10px] gap-1 px-3" onClick={() => handleReopen(crash.id)} disabled={isProcessing}>
                                        <RotateCcw className={cn("h-3 w-3", isProcessing && "animate-spin")} /> فتح
                                    </Button>
                                </div>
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

      {/* RESOLUTION DIALOG (writeBatch) */}
      <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
        <DialogContent className="sm:max-w-md bg-black border-2 border-primary/30" dir="rtl">
          <form onSubmit={handleResolveSubmit}>
            <DialogHeader className="text-right border-b border-white/10 pb-4">
              <DialogTitle className="text-xl font-black text-primary font-mono flex items-center gap-2"><Wrench className="h-5 w-5" /> Execute Atomic Repair</DialogTitle>
              <DialogDescription className="text-xs font-mono text-muted-foreground mt-2 text-right">سيتم إغلاق العطل وتوثيقه في ديوان العدالة في نبضة سحابية واحدة.</DialogDescription>
            </DialogHeader>
            <div className="py-6 space-y-4 text-right">
              <div className="bg-red-500/10 p-3 rounded border border-red-500/20 text-[10px] font-mono text-red-400 uppercase tracking-widest">TARGET: {selectedCrash?.context}</div>
              <div className="space-y-2">
                <Label className="text-xs font-black text-slate-300 block uppercase tracking-widest">ملاحظة الصيانة (إلزامي)</Label>
                <Input required autoFocus placeholder="أدخل تفاصيل الترقيع الجنائي..." value={resolveNote} onChange={e => setResolveNote(e.target.value)} className="bg-white/5 border-white/10 text-white font-mono h-12 text-right" />
              </div>
            </div>
            <DialogFooter className="border-t border-white/10 pt-4">
              <Button type="submit" disabled={isProcessing || !resolveNote} className="w-full font-black tracking-widest uppercase py-6 shadow-lg shadow-primary/10">
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : "Commit Atomic Resolution & Log"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ARCHIVE DETAIL DIALOG (SC-806 V4.8) */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-3xl bg-black border-2 border-emerald-500/30 p-0 overflow-hidden" dir="rtl">
            <div className="p-6 border-b border-white/10 flex justify-between items-center bg-emerald-500/5">
                <div className="flex items-center gap-3">
                    <div className="bg-emerald-500/20 p-2 rounded-full text-emerald-500"><History className="h-6 w-6" /></div>
                    <div>
                        <DialogTitle className="text-xl font-black text-white uppercase tracking-widest">Archive Evidence Locker</DialogTitle>
                        <DialogDescription className="text-[10px] text-emerald-500/70 font-mono uppercase">Reference: {selectedCrash?.id.slice(-8).toUpperCase()}</DialogDescription>
                    </div>
                </div>
                <Badge variant="outline" className="border-emerald-500/30 text-emerald-500 font-mono text-[10px] uppercase">{selectedCrash?.category}</Badge>
            </div>
            
            <div className="max-h-[70vh] overflow-y-auto p-6 space-y-8 bg-black/50">
                <div className="space-y-3">
                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2"><FileText className="h-3 w-3" /> Original Rupture Message</h4>
                    <div className="bg-red-500/5 border border-red-500/20 p-4 rounded-xl text-sm font-bold text-red-400 leading-relaxed text-right">{selectedCrash?.message}</div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                        <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2"><Wrench className="h-3 w-3" /> Forensic Patch Note</h4>
                        <div className="bg-emerald-500/5 border border-emerald-500/20 p-4 rounded-xl text-sm font-black text-emerald-400 leading-relaxed text-right">{selectedCrash?.resolveNote}</div>
                    </div>
                    <div className="space-y-3">
                        <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2"><ShieldCheck className="h-3 w-3" /> Resolution Signature</h4>
                        <div className="bg-white/5 border border-white/10 p-4 rounded-xl space-y-2 text-right">
                            <p className="text-xs font-bold text-slate-300">مُغلق بواسطة: <span className="font-mono text-primary">{selectedCrash?.resolvedBy}</span></p>
                            <p className="text-xs font-bold text-slate-300">التوقيت الجنائي: <span className="font-mono text-primary">{formatDate(selectedCrash?.resolvedAt, 'dd/MM/yyyy HH:mm:ss', locale)}</span></p>
                        </div>
                    </div>
                </div>

                {selectedCrash?.stack && (
                    <div className="space-y-3">
                        <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Kernel Stack Evidence</h4>
                        <pre className="bg-black border border-white/5 p-4 rounded-xl text-[10px] font-mono text-slate-500 overflow-x-auto ltr leading-tight">{selectedCrash.stack}</pre>
                    </div>
                )}
            </div>

            <div className="p-4 border-t border-white/10 flex justify-end gap-2 bg-black">
                <Button variant="outline" className="font-black text-[10px] uppercase tracking-widest border-white/10 text-slate-400 hover:bg-white/5" onClick={() => setDetailDialogOpen(false)}>Close Evidence</Button>
                <Button className="font-black text-[10px] uppercase tracking-widest bg-emerald-600 hover:bg-emerald-700 text-black" onClick={() => { setDetailDialogOpen(false); handleReopen(selectedCrash.id); }}>Unlock & Re-open Rupture</Button>
            </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
