'use client';

import { useFirestore, useCollection, useMemoFirebase, useFunctions } from '@/firebase';
import { collection, query, orderBy, limit, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { 
    Terminal, Database, ShieldAlert, Cpu, Wrench, CheckCircle2, 
    Loader2, ShieldCheck, Lock, Eye, RotateCcw, FileText, 
    Binary, XCircle, Network 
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

/**
 * @page DevCenterPage
 * @description THE REINFORCED BLACK BOX TERMINAL [SCR-942 - ARTERIAL RELOCATION]
 * [SCR-942]: Injected [ شجرة النظام ] button for surgical architectural inspection.
 * Protocol 16: Sterilized. Protocol 14: Relocation.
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
  const totalCount = crashes?.length || 0;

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
      setResolveNote('');
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'فشل الإنفاذ', description: error.message });
    } finally {
      setIsProcessing(false);
    }
  }, [functions, selectedCrash, resolveNote, isProcessing, toast]);

  const handleReopen = async (crashId: string) => {
    if (!firestore || isProcessing) return;
    setIsProcessing(true);
    try {
      const crashRef = doc(firestore, 'fatal_crashes', crashId);
      await updateDoc(crashRef, {
        status: 'active',
        reopenedAt: serverTimestamp(),
        reopenedBy: 'DEVELOPER_OVERRIDE'
      });
      toast({ title: 'تم إعادة فتح العطل 🔓' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'فشل الإجراء', description: error.message });
    } finally {
      setIsProcessing(false);
    }
  };

  const isCloudStable = !isNetworkOffline && pulseStatus === 'STABLE';
  const pulseColor = (isNetworkOffline || pulseStatus === 'ERR_RUPTURE') ? 'red' : 'emerald';

  return (
    <div className="space-y-6 animate-in fade-in duration-1000 p-2 md:p-4" dir="rtl">
      <header className="border-b border-primary/20 pb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3 font-mono text-foreground">
            <Terminal className="h-8 w-8 text-primary animate-pulse" />
            Terminal: Sovereign Monitoring
          </h1>
          <p className="text-muted-foreground text-sm mt-1">مركز الرصد الاستخباراتي ودورة حياة الأعطال.</p>
        </div>
        
        <div className="flex items-center gap-3">
            {/* [SCR-942]: THE RELOCATED SOVEREIGN TREE BUTTON */}
            <Button 
                variant="outline" 
                className="h-12 px-6 rounded-2xl font-black text-sm gap-2 border-primary/40 text-primary hover:bg-primary/10 shadow-[0_0_15px_rgba(190,174,119,0.1)] transition-all animate-in zoom-in duration-700"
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
            <span className="text-[10px] font-black text-red-500/70 uppercase">Active Ruptures</span>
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
              {isLoading ? <div className="p-12"><Skeleton className="h-12 w-full" /></div> : (
                <Table>
                  <TableHeader className="bg-red-500/10">
                    <TableRow className="border-red-500/10">
                      <TableHead className="text-right text-red-500/70 font-black py-4">السياق</TableHead>
                      <TableHead className="text-right text-red-500/70 font-black">البيانات</TableHead>
                      <TableHead className="text-left text-red-500/70 font-black">التوقيت</TableHead>
                      <TableHead className="text-center text-red-500/70 font-black">الإجراء</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeCrashes.map((crash: any) => (
                      <TableRow key={crash.id} className="border-red-500/5 hover:bg-red-500/10 transition-colors">
                        <TableCell className="font-mono text-[10px] text-red-400">{crash.context}</TableCell>
                        <TableCell className="text-xs text-slate-300 font-medium text-right line-clamp-1">{crash.message}</TableCell>
                        <TableCell className="text-[10px] font-mono text-slate-500 text-left">{formatDate(crash.timestamp, 'HH:mm:ss', locale)}</TableCell>
                        <TableCell className="text-center">
                          <Button size="sm" variant="outline" className="h-8 bg-black border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/20 font-black text-[10px]" onClick={() => { setSelectedCrash(crash); setResolveDialogOpen(true); }}>
                            <Wrench className="h-3 w-3 ml-1" /> صيانة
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
                    <TableHead className="text-right text-emerald-500/70 font-black py-4">السياق</TableHead>
                    <TableHead className="text-right text-emerald-500/70 font-black">الحل</TableHead>
                    <TableHead className="text-left text-emerald-500/70 font-black">توقيت الإغلاق</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {resolvedCrashes.map((crash: any) => (
                    <TableRow key={crash.id} className="border-emerald-500/5 opacity-80">
                      <TableCell className="font-mono text-[10px] text-red-400 text-right line-through">{crash.context}</TableCell>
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

      {/* [SCR-942]: SOVEREIGN SYSTEM TREE OVERLAY */}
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
              <div className="flex-1 overflow-hidden p-8 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent">
                  <SovereignSystemTree />
              </div>
              <div className="p-4 border-t border-white/5 bg-black text-center">
                  <p className="text-[8px] font-black text-slate-600 uppercase tracking-[0.5em]">Deep Architectural Intelligence • Secure DNA Manifest</p>
              </div>
          </DialogContent>
      </Dialog>

      {/* RESOLUTION DIALOG */}
      <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
        <DialogContent className="sm:max-w-md bg-black border-2 border-primary/30" dir="rtl">
          <form onSubmit={handleResolveSubmit}>
            <DialogHeader className="text-right">
              <DialogTitle className="text-xl font-black text-primary font-mono flex items-center gap-2"><Wrench className="h-5 w-5" /> Execute Atomic Repair</DialogTitle>
            </DialogHeader>
            <div className="py-6 space-y-4">
              <div className="space-y-2">
                <Label className="text-xs font-black text-slate-300 block uppercase">ملاحظة الصيانة</Label>
                <Input required placeholder="أدخل تفاصيل الترقيع..." value={resolveNote} onChange={e => setResolveNote(e.target.value)} className="bg-white/5 border-white/10 text-white font-mono h-12 text-right" />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={isProcessing || !resolveNote} className="w-full font-black tracking-widest uppercase py-6">
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : "Commit Resolution"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
