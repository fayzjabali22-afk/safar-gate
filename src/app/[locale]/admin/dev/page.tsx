'use client';

import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit, getCountFromServer, doc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Terminal, Database, ShieldAlert, Cpu, Wrench, CheckCircle2, Loader2, WifiOff } from 'lucide-react';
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

/**
 * @page DevCenterPage
 * @description THE REINFORCED BLACK BOX TERMINAL (UPGRADED - SC-806 V4.4 - SEALED)
 * [SC-806 V4.4]: True Pulse Integration (Physical + Cloud Sensor).
 * Protocol 16: Sterilized. Protocol 88: Zero Redundant Reads (Local Event Listeners).
 */
export default function DevCenterPage() {
  const firestore = useFirestore();
  const locale = useLocale();
  
  // [SCR-806 V4.4]: Extract pulseStatus for Cloud Integrity Check
  const { profile, pulseStatus } = useUserProfile();
  const { toast } = useToast();

  const [totalCrashes, setTotalCrashes] = useState<number>(0);
  const [activeTab, setActiveTab] = useState('active');
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [selectedCrash, setSelectedCrash] = useState<any>(null);
  const [resolveNote, setResolveNote] = useState('');
  const [isResolving, setIsResolving] = useState(false);
  
  // [SCR-806 V4.4]: Physical Network Sensor (Zero-Cost)
  const [isNetworkOffline, setIsNetworkOffline] = useState(false);

  useEffect(() => {
    // Initial check
    if (typeof window === 'undefined') return;
    setIsNetworkOffline(!navigator.onLine);
    
    // Event listeners
    const handleOnline = () => setIsNetworkOffline(false);
    const handleOffline = () => setIsNetworkOffline(true);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // [PROTOCOL 88]: Zero-Waste Stats Pulse
  useEffect(() => {
    if (!firestore || isNetworkOffline) return;
    const fetchStats = async () => {
      try {
        const collRef = collection(firestore, 'fatal_crashes');
        const snapshot = await getCountFromServer(collRef);
        setTotalCrashes(snapshot.data().count);
      } catch (e) {
        console.error("Pulse Sensor Rupture", e);
      }
    };
    fetchStats();
  }, [firestore, isNetworkOffline]);

  // [PROTOCOL 88]: Single Query Pulse
  const crashQuery = useMemoFirebase(() => {
    if (!firestore || isNetworkOffline) return null;
    return query(collection(firestore, 'fatal_crashes'), orderBy('timestamp', 'desc'), limit(100));
  }, [firestore, isNetworkOffline]);

  const { data: crashes, isLoading } = useCollection(crashQuery);

  // [PROTOCOL 88 & 16]: Local In-Memory Filtering
  const activeCrashes = useMemo(() => {
    if (!crashes) return [];
    return crashes.filter((c: any) => c.status !== 'resolved');
  }, [crashes]);

  const resolvedCrashes = useMemo(() => {
    if (!crashes) return [];
    return crashes.filter((c: any) => c.status === 'resolved');
  }, [crashes]);

  // [THE HEALING ACTION]: Atomic Update & Judicial Fusion
  const handleResolveSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || !selectedCrash || !profile) return;
    
    setIsResolving(true);
    try {
      // 1. Mark Crash as Resolved in Black Box
      const crashRef = doc(firestore, 'fatal_crashes', selectedCrash.id);
      await updateDoc(crashRef, {
        status: 'resolved',
        resolveNote: resolveNote,
        resolvedAt: serverTimestamp(),
        resolvedBy: profile.email || 'SYSTEM'
      });

      // 2. Judicial Fusion: Log the repair to Admin Logs (SSOT)
      await addDoc(collection(firestore, 'admin_logs'), {
        action: 'SYSTEM_REPAIR',
        reason: `تم إغلاق العطل [${selectedCrash.context || 'Unknown Kernel'}]. ملاحظة المبرمج: ${resolveNote}`,
        targetUserId: 'SYSTEM_KERNEL',
        adminId: profile.id || 'admin',
        adminEmail: profile.email || 'developer@safar.com',
        timestamp: serverTimestamp(),
        snapshot: { crashId: selectedCrash.id, severity: selectedCrash.severity || 'FATAL' }
      });

      toast({ title: 'تم توثيق الإصلاح سيادياً ✅', description: 'تم نقل العطل للأرشيف وتسجيله في ديوان العدالة.' });
      setResolveDialogOpen(false);
      setResolveNote('');
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'فشل التوثيق', description: error.message });
    } finally {
      setIsResolving(false);
    }
  }, [firestore, selectedCrash, profile, resolveNote, toast]);

  const openResolveDialog = (crash: any) => {
    setSelectedCrash(crash);
    setResolveNote('');
    setResolveDialogOpen(true);
  };

  // --- Dynamic Pulse Logic (SCR-806 V4.4) ---
  const isCloudStable = !isNetworkOffline && pulseStatus === 'STABLE';
  const isCloudBooting = !isNetworkOffline && (pulseStatus === 'BOOTING' || pulseStatus === 'IDENTIFIED');
  
  const getPulseColor = () => {
    if (isNetworkOffline || pulseStatus === 'ERR_RUPTURE') return 'red';
    if (isCloudBooting) return 'amber';
    return 'emerald';
  };
  const pulseColor = getPulseColor();

  return (
    <div className="space-y-6 animate-in fade-in duration-1000 p-2 md:p-4" dir="rtl">
      <header className="border-b border-primary/20 pb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3 font-mono text-foreground">
            <Terminal className="h-8 w-8 text-primary animate-pulse" />
            Terminal: Sovereign Monitoring
          </h1>
          <p className="text-muted-foreground text-sm mt-1">مركز الرصد الاستخباراتي ودورة حياة الأعطال [SCR-806 V4.4].</p>
        </div>
        <Badge variant="outline" className={cn(
            "font-mono bg-black px-4 py-1 uppercase tracking-widest text-[10px]",
            pulseColor === 'emerald' ? "text-emerald-500 border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.2)]" :
            pulseColor === 'amber' ? "text-amber-500 border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.2)]" :
            "text-red-500 border-red-500/30 shadow-[0_0_10px_rgba(239,68,68,0.2)]"
        )}>
          ● SYSTEM_INTEGRITY: {isCloudStable ? 'OPTIMAL' : isCloudBooting ? 'CONNECTING...' : 'COMPROMISED'}
        </Badge>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        {/* ENGINE PULSE CARD */}
        <Card className={cn("bg-black overflow-hidden relative group transition-colors", 
            pulseColor === 'emerald' ? "border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.1)]" :
            pulseColor === 'amber' ? "border-amber-500/30" : "border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.2)]"
        )}>
          <div className={cn("absolute top-0 left-0 w-1 h-full opacity-50 group-hover:opacity-100 transition-opacity",
             pulseColor === 'emerald' ? "bg-emerald-500" : pulseColor === 'amber' ? "bg-amber-500" : "bg-red-500"
          )} />
          <CardContent className="p-4 flex flex-col gap-1">
            <span className={cn("text-[10px] font-black uppercase flex items-center gap-1",
              pulseColor === 'emerald' ? "text-emerald-500/70" : pulseColor === 'amber' ? "text-amber-500/70" : "text-red-500/70"
            )}>
              {isNetworkOffline ? <WifiOff className="h-3 w-3"/> : <Cpu className="h-3 w-3"/>} 
              Cloud Core Engine
            </span>
            <span className={cn("text-xl font-mono font-black",
              pulseColor === 'emerald' ? "text-emerald-500 animate-pulse" : pulseColor === 'amber' ? "text-amber-500 animate-pulse" : "text-red-500"
            )}>
              {isNetworkOffline ? 'OFFLINE' : isCloudBooting ? 'BOOTING...' : pulseStatus === 'ERR_RUPTURE' ? 'RUPTURED' : 'ONLINE'}
            </span>
          </CardContent>
        </Card>
        
        {/* FIREBASE LINK CARD */}
        <Card className={cn("bg-black overflow-hidden relative group transition-colors",
             pulseColor === 'emerald' ? "border-blue-500/30" : pulseColor === 'amber' ? "border-amber-500/30" : "border-red-500/50"
        )}>
          <div className={cn("absolute top-0 left-0 w-1 h-full opacity-50 group-hover:opacity-100 transition-opacity",
              pulseColor === 'emerald' ? "bg-blue-500" : pulseColor === 'amber' ? "bg-amber-500" : "bg-red-500"
          )} />
          <CardContent className="p-4 flex flex-col gap-1">
            <span className={cn("text-[10px] font-black uppercase flex items-center gap-1",
               pulseColor === 'emerald' ? "text-blue-500/70" : pulseColor === 'amber' ? "text-amber-500/70" : "text-red-500/70"
            )}><Database className="h-3 w-3"/> Firebase Link</span>
            <span className={cn("text-xl font-mono font-black",
                pulseColor === 'emerald' ? "text-blue-500" : pulseColor === 'amber' ? "text-amber-500" : "text-red-500"
            )}>
              {isNetworkOffline ? 'DISCONNECTED' : isCloudBooting ? 'LINKING...' : pulseStatus === 'ERR_RUPTURE' ? 'FAILED' : 'SECURE'}
            </span>
          </CardContent>
        </Card>

        {/* CRASH STATS CARD */}
        <Card className="bg-black border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.1)] overflow-hidden relative group">
          <div className="absolute top-0 left-0 w-1 h-full bg-red-500 opacity-50 group-hover:opacity-100 transition-opacity" />
          <CardContent className="p-4 flex flex-col gap-1">
            <span className="text-[10px] font-black text-red-500/70 uppercase flex items-center gap-1"><ShieldAlert className="h-3 w-3"/> Recorded Ruptures</span>
            <span className="text-xl font-mono text-red-500 font-black tracking-tighter">
              {isNetworkOffline ? '--' : totalCrashes}
            </span>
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
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-14 bg-black border border-primary/20 p-1 rounded-xl mb-6">
            <TabsTrigger value="active" className="font-mono gap-2 text-sm data-[state=active]:bg-red-500/20 data-[state=active]:text-red-400 transition-all text-muted-foreground">
              <ShieldAlert className="h-4 w-4" /> ACTIVE RUPTURES ({activeCrashes.length})
            </TabsTrigger>
            <TabsTrigger value="resolved" className="font-mono gap-2 text-sm data-[state=active]:bg-emerald-500/20 data-[state=active]:text-emerald-400 transition-all text-muted-foreground">
              <CheckCircle2 className="h-4 w-4" /> RESOLVED ARCHIVE ({resolvedCrashes.length})
            </TabsTrigger>
          </TabsList>

          {/* ACTIVE CRASHES TAB */}
          <TabsContent value="active" className="m-0">
            <Card className="border-red-500/20 bg-black/90 shadow-2xl overflow-hidden rounded-2xl">
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="p-12 space-y-4"><Skeleton className="h-12 w-full bg-red-500/5" /></div>
                ) : activeCrashes.length === 0 ? (
                  <div className="p-20 text-center text-emerald-500 font-mono opacity-50 font-black">
                    NO ACTIVE RUPTURES. SYSTEM CLEAR.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-red-500/10 sticky top-0 z-10 backdrop-blur-md">
                        <TableRow className="border-red-500/10">
                          <TableHead className="text-right text-red-500/70 font-black py-4">السياق الجنائي</TableHead>
                          <TableHead className="text-right text-red-500/70 font-black">البيانات الفنية</TableHead>
                          <TableHead className="text-left text-red-500/70 font-black">التوقيت</TableHead>
                          <TableHead className="text-center text-red-500/70 font-black w-[100px]">العمليات</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {activeCrashes.map((crash: any) => (
                          <TableRow key={crash.id} className="border-red-500/5 hover:bg-red-500/10 transition-colors group">
                            <TableCell className="font-mono text-[10px] text-red-400 align-top pt-4">
                              <div className="flex flex-col gap-2 text-right">
                                <span className="font-bold tracking-tight">{crash.context}</span>
                                <div className="flex gap-1 justify-end">
                                  <Badge variant="outline" className="text-[8px] h-4 bg-black border-red-500/50 text-red-400 uppercase">{crash.severity || 'FATAL'}</Badge>
                                  <Badge variant="outline" className="text-[8px] h-4 bg-black border-blue-500/50 text-blue-400 uppercase">{crash.category || 'LOGIC'}</Badge>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-xs text-slate-300 font-medium align-top pt-4 text-right leading-relaxed">
                              {crash.message}
                            </TableCell>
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

          {/* RESOLVED CRASHES TAB */}
          <TabsContent value="resolved" className="m-0">
            <Card className="border-emerald-500/20 bg-black/90 shadow-2xl overflow-hidden rounded-2xl">
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="p-12 space-y-4"><Skeleton className="h-12 w-full bg-emerald-500/5" /></div>
                ) : resolvedCrashes.length === 0 ? (
                  <div className="p-20 text-center text-emerald-500 font-mono opacity-50 font-black">
                    NO RESOLVED ARCHIVES YET.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-emerald-500/10 sticky top-0 z-10 backdrop-blur-md">
                        <TableRow className="border-emerald-500/10">
                          <TableHead className="text-right text-emerald-500/70 font-black py-4">السياق المصلح</TableHead>
                          <TableHead className="text-right text-emerald-500/70 font-black">ملاحظة الصيانة (Judicial Log)</TableHead>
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

      {/* RESOLUTION DIALOG */}
      <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
        <DialogContent className="sm:max-w-md bg-black border-2 border-primary/30 shadow-2xl" dir="rtl">
          <form onSubmit={handleResolveSubmit}>
            <DialogHeader className="text-right border-b border-white/10 pb-4">
              <DialogTitle className="text-xl font-black text-primary font-mono flex items-center gap-2">
                <Wrench className="h-5 w-5" /> Execute Repair Protocol
              </DialogTitle>
              <DialogDescription className="text-xs font-mono text-muted-foreground mt-2 text-right">
                سيتم إغلاق العطل وإرسال نسخة من هذا التقرير لديوان العدالة فوراً.
              </DialogDescription>
            </DialogHeader>
            <div className="py-6 space-y-4">
              <div className="bg-red-500/10 p-3 rounded border border-red-500/20 text-[10px] font-mono text-red-400 text-right">
                TARGET: {selectedCrash?.context}
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-black text-slate-300 text-right block">ملاحظة الصيانة (إلزامي)</Label>
                <Input 
                  required 
                  autoFocus
                  placeholder="مثال: تم ترقيع الدالة وتصحيح المسار..."
                  value={resolveNote}
                  onChange={e => setResolveNote(e.target.value)}
                  className="bg-white/5 border-white/10 text-white font-mono h-12 text-right"
                />
              </div>
            </div>
            <DialogFooter className="border-t border-white/10 pt-4">
              <Button type="submit" disabled={isResolving || !resolveNote} className="w-full font-black tracking-widest uppercase py-6 shadow-[0_0_20px_rgba(190,174,119,0.2)]">
                {isResolving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm Resolution & Log to Judicial Hub"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
