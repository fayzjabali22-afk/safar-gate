'use client';

import { useMemo, useState, useCallback, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useDoc, useFirestore, useFunctions } from '@/firebase';
import { doc, collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ArrowRight, 
  User, 
  DollarSign, 
  ShieldCheck, 
  Fingerprint, 
  Mail, 
  Phone, 
  Calendar,
  Loader2,
  Clock,
  History,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { type Staff, PERMISSION_MATRIX } from '@/types/staff';
import { type StaffLedgerEntry, type StaffTimesheet } from '@/lib/data';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/formatters';
import { useLocale } from 'next-intl';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { StaffService } from '@/services/staff-service';
import { useToast } from '@/hooks/use-toast';
import { SovereignVaultDialog } from '@/components/admin/vault/sovereign-vault-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/**
 * @page StaffProfileDetail
 * @description THE REINFORCED SOVEREIGN OPS HUB (DIAMOND SEALED - SC-695)
 * [SC-695]: Final Forensic Sterilization. 
 * Protocol 88: Eradicated real-time listeners. Uses manual fetch (getDocs) only.
 * Protocol 30: Vault-protected financial releases.
 */
export default function StaffProfilePage() {
  const { id } = useParams();
  const router = useRouter();
  const locale = useLocale();
  const firestore = useFirestore();
  const functions = useFunctions();
  const { profile: adminProfile } = useUserProfile();
  const { toast } = useToast();

  // --- 🔒 VAULT STATE ---
  const [vaultOpen, setVaultOpen] = useState(false);
  const [vaultAction, setVaultAction] = useState<{ id: string, type: 'timesheet' | 'advance' } | null>(null);
  
  // --- 📝 DATA STATE ---
  const [ledgerEntries, setLedgerEntries] = useState<StaffLedgerEntry[]>([]);
  const [timesheetEntries, setTimesheetEntries] = useState<StaffTimesheet[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [logHoursOpen, setLogHoursOpen] = useState(false);
  const [logAdvanceOpen, setLogAdvanceOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // --- 🛰️ PRIMARY PULSE (Profile Listener) ---
  const staffRef = useMemo(() => {
    if (!firestore || !id) return null;
    return doc(firestore, 'staff_registry', id as string);
  }, [firestore, id]);

  const { data: staff, isLoading: isProfileLoading } = useDoc<Staff>(staffRef);

  // --- 🧪 ARTERIAL FETCH (Protocol 88: Manual getDocs) ---
  const fetchStaffFinancialPulse = useCallback(async () => {
    if (!firestore || !id) return;
    setIsDataLoading(true);
    try {
      const [lSnap, tSnap] = await Promise.all([
        getDocs(query(collection(firestore, 'staff_ledger'), where('staffId', '==', id), orderBy('createdAt', 'desc'), limit(20))),
        getDocs(query(collection(firestore, 'staff_timesheets'), where('staffId', '==', id), orderBy('date', 'desc'), limit(20)))
      ]);
      setLedgerEntries(lSnap.docs.map(d => ({ id: d.id, ...d.data() } as StaffLedgerEntry)));
      setTimesheetEntries(tSnap.docs.map(d => ({ id: d.id, ...d.data() } as StaffTimesheet)));
    } catch (e) {
      console.error("[Staff Artery] Data retrieval rupture:", e);
    } finally {
      setIsDataLoading(false);
    }
  }, [firestore, id]);

  useEffect(() => {
    fetchStaffFinancialPulse();
  }, [fetchStaffFinancialPulse]);

  // --- ⚙️ OPS ACTIONS (Callback Protected) ---
  const handleInitiateApproval = useCallback((actionId: string, type: 'timesheet' | 'advance') => {
    setVaultAction({ id: actionId, type });
    setVaultOpen(true);
  }, []);

  const executeApproval = useCallback(async () => {
    if (!functions || !vaultAction) return;
    setIsProcessing(true);
    try {
      await StaffService.approveAccrual(functions, vaultAction.id, vaultAction.type);
      toast({ title: "تم الاعتماد السيادي ✅", description: "تم تحديث موازين الكادر والترحيل لدفتر الأستاذ." });
      await fetchStaffFinancialPulse(); // Refresh Pulse
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'فشل الاعتماد', description: e.message });
    } finally {
      setIsProcessing(false);
      setVaultAction(null);
    }
  }, [functions, vaultAction, toast, fetchStaffFinancialPulse]);

  const handleLogTimesheet = useCallback(async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!functions) return;
    const formData = new FormData(e.currentTarget);
    setIsProcessing(true);
    try {
      await StaffService.logTimesheet(functions, {
        staffId: id as string,
        date: formData.get('date') as string,
        hours: Number(formData.get('hours')),
        task: formData.get('task') as string
      });
      toast({ title: "تم التوثيق بنجاح ✓" });
      setLogHoursOpen(false);
      await fetchStaffFinancialPulse();
    } catch (err: any) { 
      toast({ variant: 'destructive', title: 'فشل التوثيق', description: err.message }); 
    } finally { 
      setIsProcessing(false); 
    }
  }, [functions, id, toast, fetchStaffFinancialPulse]);

  const handleRequestAdvance = useCallback(async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!functions || !staff) return;
    const formData = new FormData(e.currentTarget);
    setIsProcessing(true);
    try {
      await StaffService.requestAdvance(functions, {
        staffId: id as string,
        staffName: staff.fullName,
        amount: Number(formData.get('amount')),
        description: formData.get('desc') as string
      });
      toast({ title: "تم تسجيل الطلب ✓" });
      setLogAdvanceOpen(false);
      await fetchStaffFinancialPulse();
    } catch (err: any) { 
      toast({ variant: 'destructive', title: 'فشل التسجيل', description: err.message }); 
    } finally { 
      setIsProcessing(false); 
    }
  }, [functions, id, staff, toast, fetchStaffFinancialPulse]);

  if (isProfileLoading) return <div className="flex h-[60vh] items-center justify-center opacity-30"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>;
  if (!staff) return <div className="p-8 text-center font-bold">عذراً، لم يتم العثور على ملف هذا الكادر.</div>;

  return (
    <div className="space-y-6 animate-in fade-in duration-500 p-2 md:p-4" dir="rtl">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" onClick={() => router.back()} className="rounded-full shadow-sm">
                <ArrowRight className="h-4 w-4" />
            </Button>
            <div>
                <h1 className="text-2xl font-black tracking-tight text-slate-900">{staff.fullName}</h1>
                <p className="text-xs text-muted-foreground uppercase font-bold">{staff.role} • {staff.paymentSystem === 'monthly' ? 'تعاقد شهري' : 'نظام الساعات'}</p>
            </div>
        </div>
        <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={fetchStaffFinancialPulse} disabled={isDataLoading} className="font-bold">
                <RefreshCw className={cn("h-4 w-4 ml-2", isDataLoading && "animate-spin")} /> تحديث الموازين
            </Button>
            <Button variant="outline" size="sm" onClick={() => setLogHoursOpen(true)} className="font-bold border-primary/20">
                <Clock className="ml-2 h-4 w-4 text-primary" /> تسجيل دوام
            </Button>
            <Button variant="outline" size="sm" onClick={() => setLogAdvanceOpen(true)} className="font-bold border-red-200 text-red-700 hover:bg-red-50">
                <DollarSign className="ml-2 h-4 w-4" /> صرف سلفة
            </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* SIDEBAR: Status Card */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-primary/10 overflow-hidden shadow-md">
            <div className={cn("h-2", staff.isActive ? "bg-green-500" : "bg-destructive")} />
            <CardContent className="pt-6 text-center space-y-4">
              <div className="mx-auto w-20 h-20 bg-muted rounded-full flex items-center justify-center border-2 border-dashed border-primary/20 shadow-inner">
                <User className="h-10 w-10 text-primary/40" />
              </div>
              <div>
                <Badge variant={staff.isActive ? "default" : "destructive"} className="h-6">{staff.isActive ? "نشط وصالح" : "مجمد إدارياً"}</Badge>
                <p className="text-[10px] text-muted-foreground font-mono mt-1 opacity-50 uppercase">{staff.workType}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* MAIN PANEL */}
        <div className="lg:col-span-3">
          <Tabs defaultValue="financials" className="w-full">
            <TabsList className="grid w-full grid-cols-3 h-12 bg-muted/50 border p-1 rounded-xl shadow-inner">
              <TabsTrigger value="financials" className="font-bold gap-2"><DollarSign className="h-4 w-4" /> الخزينة والPipeline</TabsTrigger>
              <TabsTrigger value="identity" className="font-bold gap-2"><Fingerprint className="h-4 w-4" /> ملف الهوية</TabsTrigger>
              <TabsTrigger value="permissions" className="font-bold gap-2"><ShieldCheck className="h-4 w-4" /> الصلاحيات</TabsTrigger>
            </TabsList>

            <TabsContent value="financials" className="mt-6 animate-in slide-in-from-bottom-2 space-y-6">
              {/* Sovereign Counters (Protocol 88 Synced) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="bg-primary/5 border-primary/20 shadow-sm">
                    <CardContent className="p-4">
                        <p className="text-[10px] font-black text-muted-foreground mb-1 uppercase tracking-widest">المستحق الصافي (Payable)</p>
                        <h3 className="text-2xl font-black text-slate-900">{(staff as any).currentBalance?.toFixed(2) || '0.00'} <span className="text-xs">{staff.currency}</span></h3>
                    </CardContent>
                </Card>
                <Card className="bg-blue-50/50 border-blue-100 shadow-sm">
                    <CardContent className="p-4">
                        <p className="text-[10px] font-black text-blue-600 mb-1 uppercase tracking-widest">ساعات معلقة (Pending)</p>
                        <h3 className="text-2xl font-black text-blue-900">{(staff as any).pendingHours || 0} <span className="text-xs">ساعة</span></h3>
                    </CardContent>
                </Card>
                <Card className="bg-red-50/50 border-red-100 shadow-sm">
                    <CardContent className="p-4">
                        <p className="text-[10px] font-black text-red-600 mb-1 uppercase tracking-widest">إجمالي السلفيات</p>
                        <h3 className="text-2xl font-black text-red-900">{(staff as any).advancesBalance?.toFixed(2) || '0.00'} <span className="text-xs">{staff.currency}</span></h3>
                    </CardContent>
                </Card>
              </div>

              {/* Approval Pipeline */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <LocalErrorBoundary fallbackTitle="تعثر محرك الدوام">
                    <Card className="border-dashed">
                        <CardHeader className="bg-muted/30 border-b pb-3"><CardTitle className="text-sm font-black flex items-center gap-2"><Clock className="h-4 w-4 text-primary" /> دوام بانتظار الاعتماد</CardTitle></CardHeader>
                        <CardContent className="p-0">
                            {isDataLoading ? <div className="p-8 text-center"><Loader2 className="animate-spin mx-auto h-4 w-4" /></div> : (
                                <Table>
                                    <TableBody>
                                        {timesheetEntries.filter(t => t.status === 'pending').map(ts => (
                                            <TableRow key={ts.id}>
                                                <TableCell className="py-2"><p className="text-[10px] font-bold">{ts.date}</p><p className="text-[9px] text-muted-foreground truncate max-w-[100px]">{ts.task}</p></TableCell>
                                                <TableCell className="font-mono font-bold text-xs">{ts.hours} س</TableCell>
                                                <TableCell className="text-left"><Button size="sm" variant="ghost" onClick={() => handleInitiateApproval(ts.id, 'timesheet')} className="text-green-600 h-7 text-[10px] font-black">اعتماد ✓</Button></TableCell>
                                            </TableRow>
                                        ))}
                                        {timesheetEntries.filter(t => t.status === 'pending').length === 0 && <TableRow><TableCell className="text-center py-8 text-[10px] text-muted-foreground opacity-50">لا يوجد دوام معلق.</TableCell></TableRow>}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </LocalErrorBoundary>

                <LocalErrorBoundary fallbackTitle="تعثر محرك السلف">
                    <Card className="border-dashed">
                        <CardHeader className="bg-muted/30 border-b pb-3"><CardTitle className="text-sm font-black flex items-center gap-2"><DollarSign className="h-4 w-4 text-red-600" /> سلف بانتظار الصرف</CardTitle></CardHeader>
                        <CardContent className="p-0">
                            {isDataLoading ? <div className="p-8 text-center"><Loader2 className="animate-spin mx-auto h-4 w-4" /></div> : (
                                <Table>
                                    <TableBody>
                                        {ledgerEntries.filter(l => l.status === 'pending' && l.type === 'advance').map(adv => (
                                            <TableRow key={adv.id}>
                                                <TableCell className="py-2"><p className="text-[10px] font-bold">طلب سلفة</p><p className="text-[9px] text-muted-foreground truncate max-w-[100px]">{adv.description}</p></TableCell>
                                                <TableCell className="font-black text-red-700 text-xs">{adv.amount} {adv.currency}</TableCell>
                                                <TableCell className="text-left"><Button size="sm" variant="ghost" onClick={() => handleInitiateApproval(adv.id, 'advance')} className="text-red-600 h-7 text-[10px] font-black">صرف الآن 💸</Button></TableCell>
                                            </TableRow>
                                        ))}
                                        {ledgerEntries.filter(l => l.status === 'pending' && l.type === 'advance').length === 0 && <TableRow><TableCell className="text-center py-8 text-[10px] text-muted-foreground opacity-50">لا توجد طلبات سلف.</TableCell></TableRow>}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </LocalErrorBoundary>
              </div>

              {/* Approved History */}
              <LocalErrorBoundary fallbackTitle="تعثر سجل السندات">
                <Card>
                    <CardHeader className="bg-muted/10 border-b"><CardTitle className="text-sm font-black flex items-center gap-2"><History className="h-4 w-4" /> التاريخ المالي المعتمد</CardTitle></CardHeader>
                    <CardContent className="p-0">
                        {isDataLoading ? <div className="p-12 text-center"><Loader2 className="animate-spin mx-auto h-6 w-6" /></div> : (
                            <Table>
                                <TableHeader className="bg-muted/20">
                                    <TableRow>
                                        <TableHead className="text-right text-[10px]">نوع السند</TableHead>
                                        <TableHead className="text-right text-[10px]">المبلغ</TableHead>
                                        <TableHead className="text-right text-[10px]">الحالة</TableHead>
                                        <TableHead className="text-right text-[10px]">التاريخ</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {ledgerEntries.filter(l => l.status !== 'pending').map((entry) => (
                                        <TableRow key={entry.id} className="hover:bg-muted/5 transition-colors">
                                            <TableCell className="text-[10px] font-bold uppercase">{entry.type}</TableCell>
                                            <TableCell className="text-[10px] font-black">{entry.amount} {entry.currency}</TableCell>
                                            <TableCell><Badge variant="outline" className="text-[8px] h-4 uppercase">{entry.status}</Badge></TableCell>
                                            <TableCell className="text-[10px] text-muted-foreground font-mono">{formatDate(entry.createdAt, 'dd/MM/yyyy', locale)}</TableCell>
                                        </TableRow>
                                    ))}
                                    {ledgerEntries.filter(l => l.status !== 'pending').length === 0 && <TableRow><TableCell colSpan={4} className="text-center py-10 text-xs opacity-30">لا توجد سجلات مالية معتمدة.</TableCell></TableRow>}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
              </LocalErrorBoundary>
            </TabsContent>

            <TabsContent value="identity" className="mt-6 space-y-6">
                <Card className="shadow-sm">
                    <CardHeader><CardTitle className="text-lg flex items-center gap-2"><User className="h-5 w-5 text-primary" /> البيانات الشخصية</CardTitle></CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                            <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground text-sm">الرقم الوطني</span><span className="font-bold">{staff.nationalId}</span></div>
                            <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground text-sm">البريد السيادي</span><span className="font-mono text-xs">{staff.email}</span></div>
                        </div>
                        <div className="space-y-4">
                            <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground text-sm">الهاتف</span><span className="font-mono">{staff.phoneNumber || "غير مسجل"}</span></div>
                            <div className="flex justify-between border-b pb-2"><span className="text-muted-foreground text-sm">تاريخ التجنيد</span><span className="font-bold text-sm">{formatDate(staff.createdAt, 'dd MMMM yyyy', locale)}</span></div>
                        </div>
                    </CardContent>
                </Card>
            </TabsContent>

            <TabsContent value="permissions" className="mt-6">
                <Card className="shadow-sm">
                    <CardHeader><CardTitle className="text-lg flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /> مصفوفة الصلاحيات</CardTitle></CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {PERMISSION_MATRIX.map((perm) => {
                                const hasPerm = (staff.permissions as any)[perm.id];
                                return (
                                    <div key={perm.id} className={cn("flex items-center gap-3 p-3 rounded-xl border transition-all", hasPerm ? "bg-primary/5 border-primary/20" : "bg-muted/20 opacity-40 grayscale")}>
                                        <perm.icon className={cn("h-4 w-4", hasPerm ? "text-primary" : "text-muted-foreground")} />
                                        <div className="flex-1"><p className="text-xs font-bold">{perm.label}</p></div>
                                        {hasPerm && <CheckCircle2 className="h-4 w-4 text-primary" />}
                                    </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Sovereign Vault Gateway */}
      <SovereignVaultDialog 
        isOpen={vaultOpen} 
        onOpenChange={setVaultOpen} 
        title="بصمة الوصول المالي" 
        description={vaultAction?.type === 'timesheet' ? "أنت على وشك اعتماد ساعات دوام وتحويلها لمستحقات نقدية." : "أنت على وشك الموافقة على صرف سلفة مالية فورية من الخزينة."}
        onVerified={executeApproval} 
      />

      {/* Log Hours Dialog */}
      <Dialog open={logHoursOpen} onOpenChange={setLogHoursOpen}>
          <DialogContent className="sm:max-w-md" dir="rtl">
              <DialogHeader><DialogTitle className="text-xl font-black">توثيق ساعات عمل</DialogTitle></DialogHeader>
              <form onSubmit={handleLogTimesheet} className="space-y-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2"><Label>التاريخ</Label><Input type="date" name="date" required defaultValue={new Date().toISOString().split('T')[0]} /></div>
                      <div className="space-y-2"><Label>الساعات</Label><Input type="number" name="hours" required placeholder="0" /></div>
                  </div>
                  <div className="space-y-2"><Label>المهمة المنجزة</Label><Input name="task" required placeholder="مثال: مراقبة ميدانية لرحلات عمان" /></div>
                  <DialogFooter><Button type="submit" className="w-full font-bold" disabled={isProcessing}>{isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : "إرسال للاعتماد"}</Button></DialogFooter>
              </form>
          </DialogContent>
      </Dialog>

      {/* Request Advance Dialog */}
      <Dialog open={logAdvanceOpen} onOpenChange={setLogAdvanceOpen}>
          <DialogContent className="sm:max-w-md" dir="rtl">
              <DialogHeader><DialogTitle className="text-xl font-black text-red-600">تسجيل طلب سلفة</DialogTitle></DialogHeader>
              <form onSubmit={handleRequestAdvance} className="space-y-4 py-4">
                  <div className="space-y-2"><Label>المبلغ ({staff.currency})</Label><Input type="number" name="amount" required className="text-xl font-black" placeholder="0.00" /></div>
                  <div className="space-y-2"><Label>السبب أو الملاحظات</Label><Input name="desc" required placeholder="أدخل سبب السلفة" /></div>
                  <DialogFooter><Button type="submit" variant="destructive" className="w-full font-bold" disabled={isProcessing}>{isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : "توثيق طلب السلفة"}</Button></DialogFooter>
              </form>
          </DialogContent>
      </Dialog>
    </div>
  );
}
