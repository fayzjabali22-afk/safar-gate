'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useFirestore, useFunctions } from '@/firebase';
import { collection, query, orderBy, limit, getDocs, doc, getDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
    Banknote, ArrowUpCircle, ArrowDownCircle, Scale, PlusCircle,
    Loader2, RefreshCw, FileText,
    TrendingUp, TrendingDown, Search, Filter, Tags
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
import { useUserProfile } from '@/hooks/use-user-profile';

/**
 * @dictionary LEDGER_TYPE_LABELS
 * Protocol 16: Moved outside component to prevent re-declaration. SSOT for labels.
 */
const LEDGER_TYPE_LABELS: Record<string, string> = {
    'INCOME_SUBSCRIPTION': 'اشتراكات النواقل',
    'INCOME_TRAVELER_FEE': 'رسوم حجز المسافرين',
    'INCOME_ADS': 'عوائد إعلانات',
    'INCOME_OTHER': 'إيرادات متنوعة',
    'EXPENSE_SALARY': 'رواتب وأجور الكوادر',
    'EXPENSE_SERVER': 'سيرفرات وتقنية',
    'EXPENSE_MARKETING': 'تسويق وإعلان',
    'EXPENSE_OTHER': 'مصروفات ونثريات أخرى',
};

/**
 * @page GeneralLedgerPage
 * @description THE REINFORCED SOVEREIGN LEDGER (DIAMOND STERILIZED - SC-706)
 * [PROTOCOL 16]: Diamond Sterilized. O(n) Aggregation. Context Integrity.
 */
export default function GeneralLedgerPage() {
    const firestore = useFirestore();
    const functions = useFunctions();
    const { checkPermission } = useUserProfile();
    const { toast } = useToast();
    const locale = useLocale();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [summary, setSummary] = useState<FinanceSummary | null>(null);
    const [entries, setEntries] = useState<LedgerEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Protocol 55: Context Integrity via URL
    const searchQuery = searchParams.get('q') || '';
    const categoryFilter = searchParams.get('cat') || 'ALL';

    const [isEntryDialogOpen, setIsEntryDialogOpen] = useState(false);
    const [isVaultOpen, setIsVaultOpen] = useState(false);
    const [newEntry, setNewEntry] = useState<Partial<LedgerEntry>>({ currency: 'JOD', category: 'EXPENSE' });

    const canAddEntry = checkPermission('financeVault');

    const updateRadarParams = useCallback((key: string, value: string) => {
        const params = new URLSearchParams(searchParams.toString());
        if (value && value !== 'ALL') {
            params.set(key, value);
        } else {
            params.delete(key);
        }
        router.replace(`${pathname}?${params.toString()}`);
    }, [router, pathname, searchParams]);

    const fetchFinancePulse = useCallback(async () => {
        if (!firestore) return;
        setIsLoading(true);
        try {
            const summaryRef = doc(firestore, 'finance_summary', 'JOD');
            const summarySnap = await getDoc(summaryRef);
            if (summarySnap.exists()) {
                setSummary({ id: summarySnap.id, ...summarySnap.data() } as FinanceSummary);
            }

            const entriesQ = query(collection(firestore, 'central_ledger'), orderBy('createdAt', 'desc'), limit(100));
            const entriesSnap = await getDocs(entriesQ);
            setEntries(entriesSnap.docs.map(d => ({ id: d.id, ...d.data() } as LedgerEntry)));

        } catch (error) {
            console.error("[Ledger Artery] Pulse Loss:", error);
            toast({ variant: 'destructive', title: 'خطأ في الجلب', description: 'تعذر الاتصال بالخزينة المركزية.' });
        } finally {
            setIsLoading(false);
        }
    }, [firestore, toast]);

    useEffect(() => { fetchFinancePulse(); }, [fetchFinancePulse]);

    /**
     * @memo filteredEntries
     * Protocol 16 & 88: Single-Pass O(n) Filtration & Aggregation.
     */
    const { filteredEntries, typeTotals } = useMemo(() => {
        const queryStr = searchQuery.toLowerCase().trim();
        const totals: Record<string, number> = {};

        const list = entries.filter(entry => {
            const matchCategory = categoryFilter === 'ALL' || entry.category === categoryFilter;
            const matchText = !queryStr ||
                (entry.sourceDetails?.toLowerCase().includes(queryStr)) ||
                (entry.constitutionalReason?.toLowerCase().includes(queryStr)) ||
                (entry.adminEmail?.toLowerCase().includes(queryStr)) ||
                (entry.type?.toLowerCase().includes(queryStr));

            const isMatch = matchCategory && matchText;

            if (isMatch) {
                totals[entry.type] = (totals[entry.type] || 0) + entry.amount;
            }
            return isMatch;
        });

        return { filteredEntries: list, typeTotals: totals };
    }, [entries, categoryFilter, searchQuery]);

    const handleInitiateEntry = useCallback(() => {
        if (!newEntry.type || !newEntry.amount || !newEntry.sourceDetails) {
            toast({ variant: 'destructive', title: 'بيانات ناقصة', description: 'يرجى ملء كافة تفاصيل القيد قبل المتابعة.' });
            return;
        }
        setIsEntryDialogOpen(false);
        setIsVaultOpen(true);
    }, [newEntry, toast]);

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
        <div className="space-y-6 animate-in fade-in duration-700 p-2 md:p-4" dir="rtl">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
                <div>
                    <h1 className="text-3xl font-black tracking-tight flex items-center gap-3 text-slate-900">
                        <Banknote className="h-8 w-8 text-primary" /> الخزينة والديوان
                    </h1>
                    <p className="text-muted-foreground text-sm mt-1">الرقابة المالية العليا بناءً على الاستحقاق الجزيئي [Sterilized].</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={fetchFinancePulse} disabled={isLoading} className="font-bold">
                        <RefreshCw className={isLoading ? "animate-spin h-4 w-4 ml-2" : "h-4 w-4 ml-2"} /> تحديث
                    </Button>
                    {canAddEntry && (
                        <Button className="font-black gap-2 bg-slate-900 hover:bg-slate-800 text-white animate-in zoom-in duration-300" onClick={() => setIsEntryDialogOpen(true)}>
                            <PlusCircle className="h-5 w-5" /> إدراج قيد
                        </Button>
                    )}
                </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-l-4 border-l-green-500 bg-green-50/30 shadow-sm">
                    <CardContent className="p-4 flex items-center gap-4">
                        <div className="p-3 bg-green-100 rounded-full"><TrendingUp className="h-5 w-5 text-green-600" /></div>
                        <div>
                            <p className="text-[10px] font-black uppercase text-slate-500">إجمالي الإيرادات</p>
                            <h3 className="text-xl font-black text-slate-900">{summary?.totalIncome?.toFixed(2) || '0.00'} <span className="text-xs">JOD</span></h3>
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-l-4 border-l-red-500 bg-red-50/30 shadow-sm">
                    <CardContent className="p-4 flex items-center gap-4">
                        <div className="p-3 bg-red-100 rounded-full"><TrendingDown className="h-5 w-5 text-red-600" /></div>
                        <div>
                            <p className="text-[10px] font-black uppercase text-slate-500">إجمالي المصروفات</p>
                            <h3 className="text-xl font-black text-slate-900">{summary?.totalExpense?.toFixed(2) || '0.00'} <span className="text-xs">JOD</span></h3>
                        </div>
                    </CardContent>
                </Card>
                <Card className={`border-l-4 shadow-md ${summary && (summary.sovereignBalance ?? 0) < 0 ? 'border-l-destructive bg-destructive/5' : 'border-l-primary bg-primary/5'}`}>
                    <CardContent className="p-4 flex items-center gap-4">
                        <div className={`p-3 rounded-full ${summary && (summary.sovereignBalance ?? 0) < 0 ? 'bg-destructive/10' : 'bg-primary/10'}`}>
                            <Scale className={`h-5 w-5 ${summary && (summary.sovereignBalance ?? 0) < 0 ? 'text-destructive' : 'text-primary'}`} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase text-slate-600">الميزان السيادي</p>
                            <h3 className="text-2xl font-black text-slate-900">{summary?.sovereignBalance?.toFixed(2) || '0.00'} <span className="text-xs">JOD</span></h3>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card className="border border-primary/20 bg-primary/5 shadow-sm">
                <CardContent className="p-4 flex flex-col md:flex-row gap-4 items-center">
                    <div className="flex items-center gap-2 text-primary font-black px-2 border-l border-primary/20 shrink-0">
                        <Filter className="h-5 w-5" /> الرادار
                    </div>
                    <div className="flex-1 relative w-full">
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="بحث استخباراتي: اسم موظف، شركة، مبرر الإنفاذ، أو بريد الكادر..."
                            value={searchQuery}
                            onChange={(e) => updateRadarParams('q', e.target.value)}
                            className="pr-10 h-12 font-bold bg-background border-primary/20 shadow-inner"
                        />
                    </div>
                    <Select value={categoryFilter} onValueChange={(v: any) => updateRadarParams('cat', v)}>
                        <SelectTrigger className="w-full md:w-[200px] h-12 font-bold bg-background border-primary/20">
                            <SelectValue placeholder="توجيه السند" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">الكل (شامل)</SelectItem>
                            <SelectItem value="INCOME" className="text-green-700 font-bold">الإيرادات (الداخل)</SelectItem>
                            <SelectItem value="EXPENSE" className="text-red-700 font-bold">المصروفات (الخارج)</SelectItem>
                        </SelectContent>
                    </Select>
                </CardContent>
            </Card>

            {Object.keys(typeTotals).length > 0 && (
                <div className="flex flex-wrap gap-2 px-1 animate-in slide-in-from-top-2 duration-500">
                    <span className="text-[10px] font-black text-muted-foreground flex items-center gap-1 w-full mb-1">
                        <Tags className="h-3 w-3" /> مجاميع الأبواب في النطاق المختار:
                    </span>
                    {Object.entries(typeTotals).map(([type, total]) => (
                        <Badge key={type} variant="secondary" className="h-7 px-3 bg-card border shadow-sm font-bold gap-2">
                            <span className="text-muted-foreground">{LEDGER_TYPE_LABELS[type] || type}:</span>
                            <span className={type.startsWith('INCOME') ? 'text-green-600' : 'text-red-600'}>
                                {total.toFixed(2)} JOD
                            </span>
                        </Badge>
                    ))}
                </div>
            )}

            <Card className="border-0 shadow-lg bg-card overflow-hidden">
                <CardContent className="p-0 max-h-[600px] overflow-y-auto">
                    {isLoading && entries.length === 0 ? (
                        <div className="p-20 text-center opacity-30"><Loader2 className="h-10 w-10 animate-spin mx-auto" /></div>
                    ) : filteredEntries.length === 0 ? (
                        <div className="p-16 text-center text-muted-foreground flex flex-col items-center gap-2">
                            <FileText className="h-10 w-10 opacity-20" />
                            <p className="font-bold text-sm">الرادار لم يرصد أي قيود تطابق بحثك.</p>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader className="bg-muted/10 sticky top-0 z-10 backdrop-blur-md">
                                <TableRow>
                                    <TableHead className="text-right text-xs">نوع القيد</TableHead>
                                    <TableHead className="text-right text-xs">الباب المالي</TableHead>
                                    <TableHead className="text-right text-xs">مدين (مصروف)</TableHead>
                                    <TableHead className="text-right text-xs">دائن (إيراد)</TableHead>
                                    <TableHead className="text-right text-xs">الحيثيات والسبب</TableHead>
                                    <TableHead className="text-right text-xs">المُنفذ والتاريخ</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredEntries.map((entry) => (
                                    <TableRow key={entry.id} className="hover:bg-muted/10 transition-colors">
                                        <TableCell>
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center gap-1.5">
                                                    {entry.category === 'INCOME' ? <ArrowUpCircle className="h-3.5 w-3.5 text-green-600" /> : <ArrowDownCircle className="h-3.5 w-3.5 text-red-600" />}
                                                    <span className="font-black text-[10px] uppercase">{entry.type.replace('INCOME_', '').replace('EXPENSE_', '').replace('_', ' ')}</span>
                                                </div>
                                                <span className="text-[8px] font-mono text-muted-foreground pl-5">{entry.id?.substring(0, 8)}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="text-[10px] h-5 bg-muted/20 font-bold border-primary/10">
                                                {LEDGER_TYPE_LABELS[entry.type] || 'عام'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="font-mono text-xs font-bold text-red-700">
                                            {entry.category === 'EXPENSE' ? entry.amount.toFixed(2) : '-'}
                                        </TableCell>
                                        <TableCell className="font-mono text-xs font-bold text-green-700">
                                            {entry.category === 'INCOME' ? entry.amount.toFixed(2) : '-'}
                                        </TableCell>
                                        <TableCell className="max-w-[200px]">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-[11px] font-bold text-foreground line-clamp-1">{entry.constitutionalReason}</span>
                                                <span className="text-[9px] text-muted-foreground italic line-clamp-1">{entry.sourceDetails}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-[10px] font-bold text-primary truncate max-w-[100px]">{entry.adminEmail?.split('@')[0] || 'SYSTEM'}</span>
                                                <span className="text-[9px] font-mono text-muted-foreground">{formatDate(entry.createdAt, 'dd/MM/yy HH:mm', locale)}</span>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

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
                                <Select onValueChange={(v) => setNewEntry({ ...newEntry, category: v as any })} defaultValue={newEntry.category}>
                                    <SelectTrigger className="font-bold"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="EXPENSE" className="text-red-600 font-bold">مصروفات (خارج)</SelectItem>
                                        <SelectItem value="INCOME" className="text-green-600 font-bold">إيرادات (داخل)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-bold">نوع القيد</Label>
                                <Select onValueChange={(v) => setNewEntry({ ...newEntry, type: v as any })}>
                                    <SelectTrigger className="font-bold"><SelectValue placeholder="اختر النوع" /></SelectTrigger>
                                    <SelectContent>
                                        {newEntry.category === 'EXPENSE' ? (
                                            <><SelectItem value="EXPENSE_SALARY">رواتب وأجور</SelectItem><SelectItem value="EXPENSE_SERVER">سيرفرات وتقنية</SelectItem><SelectItem value="EXPENSE_MARKETING">تسويق وإعلان</SelectItem><SelectItem value="EXPENSE_OTHER">نثريات أخرى</SelectItem></>
                                        ) : (
                                            <><SelectItem value="INCOME_SUBSCRIPTION">اشتراكات نواقل</SelectItem><SelectItem value="INCOME_TRAVELER_FEE">رسوم مسافرين</SelectItem><SelectItem value="INCOME_ADS">عوائد إعلانات</SelectItem><SelectItem value="INCOME_OTHER">إيرادات متنوعة</SelectItem></>
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs font-bold">المبلغ ({newEntry.currency})</Label>
                            <Input type="number" placeholder="0.00" onChange={e => setNewEntry({ ...newEntry, amount: parseFloat(e.target.value) })} className="text-2xl font-black h-14 bg-muted/20" />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs font-bold">التفاصيل الجنائية للمصدر</Label>
                            <Input placeholder="مثال: فاتورة Google Cloud لشهر مارس" onChange={e => setNewEntry({ ...newEntry, sourceDetails: e.target.value })} className="h-12" />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button onClick={handleInitiateEntry} className="w-full font-black text-lg h-14 bg-primary text-black">
                            متابعة للتوثيق والإنفاذ
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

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
