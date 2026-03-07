'use client';

import { useState, useCallback, useEffect } from 'react';
import { useFirestore, useFunctions } from '@/firebase';
import { collection, query, orderBy, limit, getDocs, doc, getDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Banknote, 
  ArrowUpCircle, 
  ArrowDownCircle, 
  Scale, 
  PlusCircle, 
  Loader2, 
  RefreshCw, 
  History,
  FileText,
  ShieldCheck,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDate } from '@/lib/formatters';
import { useLocale } from 'next-intl';
import type { LedgerEntry, FinanceSummary } from '@/lib/data';
import { SovereignVaultDialog } from '@/components/admin/vault/sovereign-vault-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/**
 * @page GeneralLedgerPage
 * @description THE CENTRAL BANK OF SAFAR (SC-690-FINAL-STERILIZED)
 * [SC-690]: Final General Ledger UI. Zero-Waste reads via Summary Node.
 * Protocol 16: Sterilized component with SSOT data mapping.
 */
export default function GeneralLedgerPage() {
  const firestore = useFirestore();
  const functions = useFunctions();
  const { toast } = useToast();
  const locale = useLocale();

  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // UI States
  const [isEntryDialogOpen, setIsEntryDialogOpen] = useState(false);
  const [isVaultOpen, setIsVaultOpen] = useState(false);
  const [newEntry, setNewEntry] = useState<Partial<LedgerEntry>>({ currency: 'JOD', category: 'EXPENSE' });

  const fetchFinancePulse = useCallback(async () => {
    if (!firestore) return;
    setIsLoading(true);
    try {
      // 1. Fetch Atomic Summary (Protocol 88: 1 Read)
      const summaryRef = doc(firestore, 'finance_summary', 'JOD');
      const summarySnap = await getDoc(summaryRef);
      if (summarySnap.exists()) {
        setSummary({ id: summarySnap.id, ...summarySnap.data() } as FinanceSummary);
      }

      // 2. Fetch Recent Ledger History
      const entriesQ = query(collection(firestore, 'central_ledger'), orderBy('createdAt', 'desc'), limit(50));
      const entriesSnap = await getDocs(entriesQ);
      setEntries(entriesSnap.docs.map(d => ({ id: d.id, ...d.data() } as LedgerEntry)));

    } catch (error) {
      console.error("[Ledger Artery] Pulse Loss:", error);
      toast({ variant: 'destructive', title: 'خطأ في الجلب', description: 'تعذر الاتصال بالخزينة المركزية.' });
    } finally {
      setIsLoading(false);
    }
  }, [firestore, toast]);

  useEffect(() => {
    fetchFinancePulse();
  }, [fetchFinancePulse]);

  const handleInitiateEntry = () => {
    if (!newEntry.type || !newEntry.amount || !newEntry.sourceDetails) {
        toast({ variant: 'destructive', title: 'بيانات ناقصة', description: 'يرجى ملء كافة تفاصيل القيد قبل المتابعة.' });
        return;
    }
    setIsEntryDialogOpen(false);
    setIsVaultOpen(true);
  };

  const executeVaultInference = useCallback(async (reason: string) => {
    if (!functions) return;
    setIsLoading(true);
    try {
        const addEntryFn = httpsCallable(functions, 'addManualLedgerEntry');
        await addEntryFn({ ...newEntry, constitutionalReason: reason });
        
        toast({ title: "تم التوثيق السيادي ✅", description: "تم إنفاذ القيد اليدوي وتحديث ميزان القلعة." });
        setNewEntry({ currency: 'JOD', category: 'EXPENSE' });
        await fetchFinancePulse();
    } catch (error: any) {
        toast({ variant: "destructive", title: "فشل الإنفاذ", description: error.message });
    } finally {
        setIsLoading(false);
    }
  }, [functions, newEntry, fetchFinancePulse, toast]);

  return (
    <div className="space-y-8 animate-in fade-in duration-700 p-2 md:p-4" dir="rtl">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3 text-slate-900">
            <Banknote className="h-8 w-8 text-primary" />
            الديوان والخزينة المركزية
          </h1>
          <p className="text-muted-foreground text-sm mt-1">الرقابة المالية العليا والميزان السيادي [SC-690].</p>
        </div>
        <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={fetchFinancePulse} disabled={isLoading} className="font-bold border-primary/20">
                <RefreshCw className={isLoading ? "animate-spin h-4 w-4 ml-2" : "h-4 w-4 ml-2"} />
                تحديث النبضة
            </Button>
            <Button className="font-black gap-2 bg-slate-900 hover:bg-slate-800 text-white" onClick={() => setIsEntryDialogOpen(true)}>
                <PlusCircle className="h-5 w-5" />
                إدراج قيد مالي يدوي
            </Button>
        </div>
      </header>

      {/* 📊 Sovereign Balances (The Big 3) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-l-4 border-l-green-500 bg-green-50/30 shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
                <div className="p-3 bg-green-100 rounded-full"><TrendingUp className="h-6 w-6 text-green-600" /></div>
                <div>
                    <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest">إجمالي الإيرادات</p>
                    <h3 className="text-2xl font-black text-slate-900">{summary?.totalIncome?.toFixed(2) || '0.00'} <span className="text-xs">JOD</span></h3>
                </div>
            </CardContent>
        </Card>

        <Card className="border-l-4 border-l-red-500 bg-red-50/30 shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
                <div className="p-3 bg-red-100 rounded-full"><TrendingDown className="h-6 w-6 text-red-600" /></div>
                <div>
                    <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest">إجمالي المصروفات</p>
                    <h3 className="text-2xl font-black text-slate-900">{summary?.totalExpense?.toFixed(2) || '0.00'} <span className="text-xs">JOD</span></h3>
                </div>
            </CardContent>
        </Card>

        <Card className={`border-l-4 shadow-md ${summary && summary.sovereignBalance < 0 ? 'border-l-destructive bg-destructive/5' : 'border-l-primary bg-primary/5'}`}>
            <CardContent className="p-6 flex items-center gap-4">
                <div className={`p-3 rounded-full ${summary && summary.sovereignBalance < 0 ? 'bg-destructive/10' : 'bg-primary/10'}`}>
                    <Scale className={`h-6 w-6 ${summary && summary.sovereignBalance < 0 ? 'text-destructive' : 'text-primary'}`} />
                </div>
                <div>
                    <p className="text-[10px] font-black uppercase text-slate-600 tracking-widest">الميزان السيادي (الصافي)</p>
                    <h3 className="text-3xl font-black text-slate-900">{summary?.sovereignBalance?.toFixed(2) || '0.00'} <span className="text-sm">JOD</span></h3>
                </div>
            </CardContent>
        </Card>
      </div>

      {/* 📑 Ledger History */}
      <Card className="border-0 shadow-lg bg-card">
        <CardHeader className="bg-muted/30 border-b">
            <div className="flex items-center justify-between">
                <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                        <History className="h-5 w-5 text-primary" />
                        سجل دفتر الأستاذ (The Ledger)
                    </CardTitle>
                    <CardDescription>توثيق جنائي لكافة التدفقات المالية الصادرة والواردة.</CardDescription>
                </div>
                <Badge variant="outline" className="font-mono text-[10px]">LATEST 50 ENTRIES</Badge>
            </div>
        </CardHeader>
        <CardContent className="p-0">
            {isLoading && entries.length === 0 ? (
                <div className="p-20 text-center opacity-30"><Loader2 className="h-10 w-10 animate-spin mx-auto" /></div>
            ) : entries.length === 0 ? (
                <div className="p-20 text-center text-muted-foreground flex flex-col items-center gap-2">
                    <FileText className="h-12 w-12 opacity-20" />
                    <p className="font-bold">دفتر الأستاذ خاوٍ تماماً.</p>
                </div>
            ) : (
                <Table>
                    <TableHeader className="bg-muted/10">
                        <TableRow>
                            <TableHead className="text-right">نوع القيد</TableHead>
                            <TableHead className="text-right">التصنيف</TableHead>
                            <TableHead className="text-right">المبلغ</TableHead>
                            <TableHead className="text-right">الحيثيات والسبب</TableHead>
                            <TableHead className="text-right">التوقيت</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {entries.map((entry) => (
                            <TableRow key={entry.id} className="hover:bg-muted/5 transition-colors">
                                <TableCell>
                                    <div className="flex items-center gap-2">
                                        {entry.category === 'INCOME' ? <ArrowUpCircle className="h-4 w-4 text-green-600" /> : <ArrowDownCircle className="h-4 w-4 text-red-600" />}
                                        <span className="font-black text-xs uppercase">{entry.type.replace('INCOME_', '').replace('EXPENSE_', '').replace('_', ' ')}</span>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <Badge variant={entry.category === 'INCOME' ? 'default' : 'destructive'} className="h-5 text-[10px]">
                                        {entry.category === 'INCOME' ? 'إيراد' : 'مصروف'}
                                    </Badge>
                                </TableCell>
                                <TableCell className={`font-black text-sm ${entry.category === 'INCOME' ? 'text-green-700' : 'text-red-700'}`}>
                                    {entry.category === 'INCOME' ? '+' : '-'}{entry.amount.toFixed(2)} {entry.currency}
                                </TableCell>
                                <TableCell className="max-w-[300px]">
                                    <div className="flex flex-col">
                                        <span className="text-xs font-bold text-foreground truncate">{entry.constitutionalReason}</span>
                                        <span className="text-[10px] text-muted-foreground italic truncate">{entry.sourceDetails}</span>
                                    </div>
                                </TableCell>
                                <TableCell className="text-[10px] font-mono text-muted-foreground">
                                    {formatDate(entry.createdAt, 'dd/MM/yyyy HH:mm', locale)}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            )}
        </CardContent>
      </Card>

      <div className="bg-primary/5 p-6 rounded-2xl border border-dashed border-primary/20 flex items-center gap-4">
          <ShieldCheck className="h-8 w-8 text-primary" />
          <div>
              <h4 className="font-black text-sm mb-1 text-primary">النزاهة المالية السيادية</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                  أيها القائد، كل قيد يدوي يُسجل هنا يتم توثيقه للأبد في السجل الجنائي المالي. لا يمكن حذف أو تعديل أي قيد بعد إنفاذه، الموازين تُصحح فقط بقيود عكسية موثقة لضمان براءة الذمة المطلقة.
              </p>
          </div>
      </div>

      {/* Manual Entry Dialog */}
      <Dialog open={isEntryDialogOpen} onOpenChange={setIsEntryDialogOpen}>
          <DialogContent className="sm:max-w-md" dir="rtl">
              <DialogHeader>
                  <DialogTitle className="text-xl font-black">إدراج قيد محاسبي</DialogTitle>
                  <DialogDescription>تأكد من دقة البيانات، سيتم طلب الرمز السيادي للإنفاذ السحابي.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                          <Label className="text-xs font-bold">التوجيه المالي</Label>
                          <Select onValueChange={(v) => setNewEntry({...newEntry, category: v as any})} defaultValue={newEntry.category}>
                              <SelectTrigger className="font-bold"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                  <SelectItem value="EXPENSE" className="text-red-600 font-bold">مصروفات (خارج)</SelectItem>
                                  <SelectItem value="INCOME" className="text-green-600 font-bold">إيرادات (داخل)</SelectItem>
                              </SelectContent>
                          </Select>
                      </div>
                      <div className="space-y-2">
                          <Label className="text-xs font-bold">نوع القيد</Label>
                          <Select onValueChange={(v) => setNewEntry({...newEntry, type: v as any})}>
                              <SelectTrigger className="font-bold"><SelectValue placeholder="اختر النوع" /></SelectTrigger>
                              <SelectContent>
                                  {newEntry.category === 'EXPENSE' ? (
                                      <>
                                        <SelectItem value="EXPENSE_SALARY">رواتب وأجور</SelectItem>
                                        <SelectItem value="EXPENSE_SERVER">سيرفرات وتقنية</SelectItem>
                                        <SelectItem value="EXPENSE_MARKETING">تسويق وإعلان</SelectItem>
                                        <SelectItem value="EXPENSE_OTHER">نثريات أخرى</SelectItem>
                                      </>
                                  ) : (
                                      <>
                                        <SelectItem value="INCOME_SUBSCRIPTION">اشتراكات نواقل</SelectItem>
                                        <SelectItem value="INCOME_TRAVELER_FEE">رسوم مسافرين</SelectItem>
                                        <SelectItem value="INCOME_ADS">عوائد إعلانات</SelectItem>
                                        <SelectItem value="INCOME_OTHER">إيرادات متنوعة</SelectItem>
                                      </>
                                  )}
                              </SelectContent>
                          </Select>
                      </div>
                  </div>
                  <div className="space-y-2">
                      <Label className="text-xs font-bold">المبلغ ({newEntry.currency})</Label>
                      <Input type="number" placeholder="0.00" onChange={e => setNewEntry({...newEntry, amount: parseFloat(e.target.value)})} className="text-2xl font-black h-14 bg-muted/20" />
                  </div>
                  <div className="space-y-2">
                      <Label className="text-xs font-bold">التفاصيل الجنائية للمصدر</Label>
                      <Input placeholder="مثال: فاتورة Google Cloud لشهر مارس" onChange={e => setNewEntry({...newEntry, sourceDetails: e.target.value})} className="h-12" />
                  </div>
              </div>
              <DialogFooter>
                  <Button onClick={handleInitiateEntry} className="w-full font-black text-lg h-14 bg-primary text-black">
                      متابعة للتوثيق والإنفاذ
                  </Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>

      {/* Stage 2: Vault Authorization */}
      <SovereignVaultDialog 
        isOpen={isVaultOpen} 
        onOpenChange={setIsVaultOpen} 
        title="بصمة الوصول المالي" 
        description={`أنت على وشك إدراج قيد (${newEntry.category === 'INCOME' ? 'إيراد' : 'مصروف'}) بقيمة ${newEntry.amount} ${newEntry.currency} في دفتر الأستاذ العام.`}
        onVerified={executeVaultInference} 
      />
    </div>
  );
}