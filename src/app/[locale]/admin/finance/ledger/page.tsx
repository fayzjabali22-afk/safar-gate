
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useFirestore, useFunctions } from '@/firebase';
import { doc, getDoc, collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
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
  ShieldCheck
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDate } from '@/lib/formatters';
import { useLocale } from 'next-intl';
import type { LedgerEntry, FinanceSummary } from '@/lib/data';
import { SovereignVaultDialog } from '@/components/admin/vault/sovereign-vault-dialog';

/**
 * @page GeneralLedgerPage
 * @description THE CENTRAL BANK OF SAFAR (SC-690 Phase 2)
 * [SC-690]: General Ledger UI. Zero-Waste reads via Summary Node.
 */
export default function GeneralLedgerPage() {
  const firestore = useFirestore();
  const functions = useFunctions();
  const { toast } = useToast();
  const locale = useLocale();

  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isVaultOpen, setIsVaultOpen] = useState(false);

  const fetchFinancePulse = useCallback(async () => {
    if (!firestore) return;
    setIsLoading(true);
    try {
      // 1. قراءة الميزان التراكمي (1 Read)
      const summaryRef = doc(firestore, 'finance_summary', 'JOD');
      const summarySnap = await getDoc(summaryRef);
      if (summarySnap.exists()) {
        setSummary({ id: summarySnap.id, ...summarySnap.data() } as FinanceSummary);
      }

      // 2. قراءة آخر 20 قيد مالي
      const entriesQ = query(collection(firestore, 'central_ledger'), orderBy('createdAt', 'desc'), limit(20));
      const entriesSnap = await getDocs(entriesQ);
      setEntries(entriesSnap.docs.map(d => ({ id: d.id, ...d.data() } as LedgerEntry)));

    } catch (error) {
      console.error("[Ledger Artery] Pulse Loss:", error);
    } finally {
      setIsLoading(false);
    }
  }, [firestore]);

  useEffect(() => {
    fetchFinancePulse();
  }, [fetchFinancePulse]);

  const handleManualEntry = async (reason: string) => {
      // This is a placeholder for the actual manual entry logic
      // Will be fully implemented in the next injection step
      toast({ title: "بوابة الإدخال جاهزة", description: "سيتم فتح نافذة تفاصيل القيد الآن." });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700" dir="rtl">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
            <Banknote className="h-8 w-8 text-primary" />
            دفتر الأستاذ والديوان المركزي
          </h1>
          <p className="text-muted-foreground text-sm mt-1">الرقابة المالية العليا والميزان السيادي [SC-690].</p>
        </div>
        <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={fetchFinancePulse} disabled={isLoading}>
                <RefreshCw className={isLoading ? "animate-spin h-4 w-4" : "h-4 w-4"} />
            </Button>
            <Button className="font-bold gap-2" onClick={() => setIsVaultOpen(true)}>
                <PlusCircle className="h-4 w-4" />
                إضافة قيد مالي يدوي
            </Button>
        </div>
      </header>

      {/* 📊 Sovereign Balances (The Big 3) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-green-500/20 bg-green-500/5 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-green-500" />
            <CardHeader className="pb-2">
                <CardDescription className="text-[10px] font-black uppercase tracking-widest text-green-600">إجمالي الإيرادات</CardDescription>
                <CardTitle className="text-3xl font-black text-green-700">
                    {summary?.totalIncome?.toFixed(2) || '0.00'} <span className="text-sm font-bold">JOD</span>
                </CardTitle>
            </CardHeader>
            <CardContent>
                <ArrowUpCircle className="h-12 w-12 text-green-500/20 absolute -bottom-2 -left-2" />
            </CardContent>
        </Card>

        <Card className="border-red-500/20 bg-red-500/5 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-red-500" />
            <CardHeader className="pb-2">
                <CardDescription className="text-[10px] font-black uppercase tracking-widest text-red-600">إجمالي المصروفات</CardDescription>
                <CardTitle className="text-3xl font-black text-red-700">
                    {summary?.totalExpense?.toFixed(2) || '0.00'} <span className="text-sm font-bold">JOD</span>
                </CardTitle>
            </CardHeader>
            <CardContent>
                <ArrowDownCircle className="h-12 w-12 text-red-500/20 absolute -bottom-2 -left-2" />
            </CardContent>
        </Card>

        <Card className="border-primary/20 bg-primary/5 relative overflow-hidden shadow-lg">
            <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
            <CardHeader className="pb-2">
                <CardDescription className="text-[10px] font-black uppercase tracking-widest text-primary">الميزان السيادي (الصافي)</CardDescription>
                <CardTitle className="text-4xl font-black">
                    {summary?.sovereignBalance?.toFixed(2) || '0.00'} <span className="text-sm font-bold">JOD</span>
                </CardTitle>
            </CardHeader>
            <CardContent>
                <Scale className="h-12 w-12 text-primary/20 absolute -bottom-2 -left-2" />
            </CardContent>
        </Card>
      </div>

      {/* 📑 Ledger History */}
      <Card className="border-0 shadow-md">
        <CardHeader className="bg-muted/30 border-b">
            <div className="flex items-center justify-between">
                <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                        <History className="h-5 w-5 text-primary" />
                        سجل القيود المالية (Ledger)
                    </CardTitle>
                    <CardDescription>توثيق جنائي لكافة التدفقات المالية الصادرة والواردة.</CardDescription>
                </div>
                <Badge variant="outline" className="font-mono text-[10px]">LATEST 20 ENTRIES</Badge>
            </div>
        </CardHeader>
        <CardContent className="p-0">
            {isLoading ? (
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
                            <TableRow className="h-12">
                                <TableHead className="text-right">نوع القيد</TableHead>
                                <TableHead className="text-right">التصنيف</TableHead>
                                <TableHead className="text-right">المبلغ</TableHead>
                                <TableHead className="text-right">الحيثيات والسبب</TableHead>
                                <TableHead className="text-right">التوقيت</TableHead>
                            </TableRow>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {entries.map((entry) => (
                            <TableRow key={entry.id} className="hover:bg-muted/5 transition-colors">
                                <TableCell>
                                    <div className="flex items-center gap-2">
                                        {entry.category === 'INCOME' ? <ArrowUpCircle className="h-4 w-4 text-green-600" /> : <ArrowDownCircle className="h-4 w-4 text-red-600" />}
                                        <span className="font-black text-xs uppercase">{entry.type.replace('_', ' ')}</span>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <Badge variant={entry.category === 'INCOME' ? 'default' : 'destructive'} className="h-5 text-[10px]">
                                        {entry.category === 'INCOME' ? 'إيراد' : 'مصروف'}
                                    </Badge>
                                </TableCell>
                                <TableCell className="font-black text-sm">
                                    {entry.amount.toFixed(2)} {entry.currency}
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
              <h4 className="font-black text-sm mb-1">النزاهة المالية السيادية</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                  أيها القائد، كل قيد يدوي يُسجل هنا يتم توثيقه للأبد في السجل الجنائي المالي. لا يمكن حذف أو تعديل أي قيد بعد إنفاذه، الموازين تُصحح فقط بقيود عكسية موثقة.
              </p>
          </div>
      </div>

      <SovereignVaultDialog 
        isOpen={isVaultOpen}
        onOpenChange={setIsVaultOpen}
        title="بصمة الوصول المالي"
        description="أنت على وشك الدخول لغرفة الإدخال اليدوي لدفتر الأستاذ. هذا الإجراء يتطلب التحقق من الـ PIN السيادي."
        onVerified={handleManualEntry}
      />
    </div>
  );
}
