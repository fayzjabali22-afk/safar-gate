'use client';

import { useState, useCallback } from 'react';
import { useCollection, useFunctions, useFirestore } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, CheckCircle, XCircle, Eye, RefreshCw, History, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDate } from '@/lib/formatters';
import type { TopupRequest } from '@/lib/data';
import { useLocale, useTranslations } from 'next-intl';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SovereignVaultDialog } from '@/components/admin/vault/sovereign-vault-dialog';

/**
 * @page AdminFinancePage
 * @description THE REINFORCED TREASURY (STERILIZED - SC-683)
 * [STERILIZED]: Applied Protocol 16. Memoized all action handlers.
 * Enforced Vault PIN Security for top-up approvals.
 */
export default function AdminFinancePage() {
  const firestore = useFirestore();
  const functions = useFunctions();
  const { toast } = useToast();
  const locale = useLocale();
  const tError = useTranslations('errorDictionary');
  const tCommon = useTranslations('common');
  
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [processingRejectId, setProcessingRejectId] = useState<string | null>(null);

  // Vault State
  const [vaultOpen, setVaultOpen] = useState(false);
  const [activeRequestForVault, setActiveRequestForVault] = useState<TopupRequest | null>(null);

  const { data: requests, isLoading } = useCollection(
    firestore ? query(
        collection(firestore, 'topup_requests'),
        where('status', '==', 'PENDING'),
        orderBy('createdAt', 'desc')
    ) : null
  );

  const { data: history, isLoading: isLoadingHistory } = useCollection(
    firestore ? query(
        collection(firestore, 'topup_requests'),
        where('status', 'in', ['APPROVED', 'REJECTED']),
        orderBy('processedAt', 'desc'),
        limit(20)
    ) : null
  );
  
  const handleAttemptApprove = useCallback((request: TopupRequest) => {
      setActiveRequestForVault(request);
      setVaultOpen(true);
  }, []);

  const executeApproval = useCallback(async (reason: string) => {
    if (!functions || !activeRequestForVault) return;
    
    const request = activeRequestForVault;
    setProcessingId(request.id);
    const approveFn = httpsCallable(functions, 'approveTopup');

    try {
        await approveFn({ requestId: request.id, adminNote: reason });
        toast({ title: tCommon('success'), description: "تم تفعيل الاشتراك وتوثيق المعاملة في الخزنة." });
    } catch (error: any) {
        toast({ 
            variant: "destructive", 
            title: tCommon('error'), 
            description: tError(error.message || 'DEFAULT') 
        });
    } finally {
        setProcessingId(null);
        setActiveRequestForVault(null);
    }
  }, [functions, activeRequestForVault, tCommon, tError, toast]);

  const handleReject = useCallback(async (request: any) => {
      if (!functions) return;
      
      const reason = prompt(`سبب رفض طلب الناقل ${request.carrierName}:`, "صورة الإيصال غير واضحة / المبلغ غير مطابق");
      
      if (reason === null) return;

      setProcessingRejectId(request.id);
      const rejectFn = httpsCallable(functions, 'rejectTopup');

      try {
          await rejectFn({ requestId: request.id, reason });
          toast({ 
              title: tCommon('success'), 
              description: "تم تحديث الحالة وإغلاق الطلب."
          });
      } catch (error: any) {
          toast({ 
              variant: "destructive", 
              title: tCommon('error'), 
              description: tError(error.message || 'DEFAULT') 
          });
      } finally {
          setProcessingRejectId(null);
      }
  }, [functions, tCommon, tError, toast]);


  return (
    <div className="p-4 md:p-8 space-y-6 bg-slate-50 min-h-screen" dir="rtl">
      <div className="flex justify-between items-center">
        <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">الخزينة المركزية</h1>
            <p className="text-slate-500 mt-1 text-sm">مراجعة واعتماد وتوثيق التدفقات المالية السيادية [Vault Secured].</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
            <RefreshCw className="w-4 h-4 ml-2" /> تحديث البيانات
        </Button>
      </div>

      <Tabs defaultValue="pending" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-md mb-6">
            <TabsTrigger value="pending" className="font-bold gap-2">
                <Clock className="h-4 w-4" />
                طلبات معلقة
                {requests && requests.length > 0 && <Badge variant="destructive" className="h-5 px-1.5">{requests.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="history" className="font-bold gap-2">
                <History className="h-4 w-4" />
                سجل الاعتمادات
            </TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
            <Card className="border-0 shadow-md">
                <CardHeader className="bg-white border-b pb-4">
                    <CardTitle className="text-lg flex items-center gap-2">
                        ⏳ طلبات قيد المراجعة الفنية
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    {isLoading ? (
                        <div className="p-12 text-center text-muted-foreground">
                            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
                            جاري تحميل البيانات...
                        </div>
                    ) : requests && requests.length > 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-slate-50">
                                    <TableHead className="text-right">الناقل</TableHead>
                                    <TableHead className="text-right">المبلغ</TableHead>
                                    <TableHead className="text-right">الطريقة</TableHead>
                                    <TableHead className="text-right">التاريخ</TableHead>
                                    <TableHead className="text-center">الإثبات</TableHead>
                                    <TableHead className="text-center">إجراء</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {requests.map((req: any) => (
                                    <TableRow key={req.id}>
                                        <TableCell className="font-black">{req.carrierName}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="text-base px-3 py-1 font-bold border-green-200 bg-green-50 text-green-700">
                                                {req.amount} {req.currency}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-xs font-bold text-muted-foreground">{req.method}</TableCell>
                                        <TableCell className="text-slate-500 text-[10px] font-mono">
                                        {req.createdAt?.toDate
                                            ? formatDate(req.createdAt.toDate(), 'd MMM yyyy, h:mm a', locale)
                                            : 'الآن'}
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <Dialog>
                                                <DialogTrigger asChild>
                                                    <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-700 hover:bg-blue-50">
                                                        <Eye className="w-4 h-4 ml-1" /> معاينة
                                                    </Button>
                                                </DialogTrigger>
                                                <DialogContent className="max-w-2xl p-0 overflow-hidden bg-black border-0">
                                                    <img 
                                                        src={req.proofImageUrl} 
                                                        alt="Receipt" 
                                                        className="w-full h-auto max-h-[80vh] object-contain" 
                                                    />
                                                </DialogContent>
                                            </Dialog>
                                        </TableCell>
                                        <TableCell className="text-center">
                                            <div className="flex justify-center gap-2">
                                                <Button 
                                                    size="sm" 
                                                    className="bg-green-600 hover:bg-green-700 text-white min-w-[90px]"
                                                    onClick={() => handleAttemptApprove(req)}
                                                    disabled={!!processingId}
                                                >
                                                    {processingId === req.id ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                                                        <>
                                                            <CheckCircle className="w-4 h-4 ml-2" /> موافقة
                                                        </>
                                                    )}
                                                </Button>
                                                <Button 
                                                    size="sm" 
                                                    variant="outline" 
                                                    className="text-red-600 border-red-200 hover:bg-red-50"
                                                    onClick={() => handleReject(req)}
                                                    disabled={!!processingRejectId || !!processingId}
                                                >
                                                    {processingRejectId === req.id ? (
                                                        <Loader2 className="w-4 h-4 animate-spin" />
                                                    ) : (
                                                        <>
                                                            <XCircle className="w-4 h-4" />
                                                        </>
                                                    )}
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <div className="p-12 text-center">
                            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <CheckCircle className="w-8 h-8 text-slate-300" />
                            </div>
                            <h3 className="text-lg font-medium text-slate-900">لا توجد طلبات معلقة</h3>
                            <p className="text-slate-500">الخزينة مستقرة، وجميع طلبات تمت معالجتها.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="history">
            <Card className="border-0 shadow-md">
                <CardHeader className="bg-white border-b pb-4">
                    <CardTitle className="text-lg flex items-center gap-2 text-muted-foreground">
                        📑 السجل المالي التاريخي (Ledger)
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    {isLoadingHistory ? (
                        <div className="p-12 text-center"><Loader2 className="animate-spin mx-auto" /></div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-slate-50">
                                    <TableHead className="text-right">الناقل</TableHead>
                                    <TableHead className="text-right">المبلغ</TableHead>
                                    <TableHead className="text-right">الحالة</TableHead>
                                    <TableHead className="text-right">توقيت المعالجة</TableHead>
                                    <TableHead className="text-right">السبب/الملاحظات</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {history?.map((h: any) => (
                                    <TableRow key={h.id} className="opacity-80">
                                        <TableCell className="font-bold">{h.carrierName}</TableCell>
                                        <TableCell>{h.amount} {h.currency}</TableCell>
                                        <TableCell>
                                            <Badge variant={h.status === 'APPROVED' ? 'default' : 'destructive'} className="h-5 text-[10px]">
                                                {h.status === 'APPROVED' ? 'معتمد ✅' : 'مرفوض ❌'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-[10px] font-mono">
                                            {h.processedAt?.toDate ? formatDate(h.processedAt.toDate(), 'd MMM yyyy, h:mm a', locale) : '-'}
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground italic">
                                            {h.rejectionReason || 'معالجة نظامية'}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>

      {activeRequestForVault && (
          <SovereignVaultDialog 
            isOpen={vaultOpen}
            onOpenChange={setVaultOpen}
            title="اعتماد تدفق مالي"
            description={`أنت على وشك تفعيل رصيد للناقل ${activeRequestForVault.carrierName} بمبلغ ${activeRequestForVault.amount} ${activeRequestForVault.currency}.`}
            onVerified={executeApproval}
          />
      )}
    </div>
  );
}
