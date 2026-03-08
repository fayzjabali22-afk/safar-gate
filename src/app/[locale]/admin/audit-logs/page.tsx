
'use client';
import { useState, useCallback, useEffect, useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { 
  FileText, Activity, ShieldAlert, Coins, User, Info, ScanEye, 
  Filter, Shield, Search, ArrowRight, ShieldCheck, History,
  Fingerprint, Users, Briefcase
} from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit, where } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/formatters';
import { useAdmin } from '@/hooks/use-admin';
import { Badge } from '@/components/ui/badge';
import { useLocale } from 'next-intl';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import StaffPage from '../staff/page'; // Import the staff registry as a sub-view

/**
 * @page JudicialHubPage (Formerly AuditLogs)
 * @description THE REINFORCED JUDICIAL HUB (STERILIZED - SC-806 V3.3)
 * [SC-806 V3.3]: Fused Identity and Audit into a single Judicial Artery.
 * Protocol 16: Sterilized. Protocol 43: Modular Fusion.
 */

interface AdminLog {
    id: string;
    action: 'FREEZE' | 'UNFREEZE' | 'PRICING_UPDATE' | 'HR_ACTION' | 'MARKET_OPENED' | 'VAULT_ACCESS_GRANTED' | 'VAULT_ACCESS_DENIED';
    freezeType?: 'financial' | 'behavioral' | 'security';
    reason: string;
    targetUserId: string;
    adminId: string;
    adminEmail?: string;
    timestamp: any; 
    snapshot?: any;
}

const getActionBadge = (log: AdminLog) => {
  switch(log.action) {
      case 'PRICING_UPDATE':
          return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 gap-1"><Coins className="h-3 w-3"/> تعديل مالي</Badge>;
      case 'FREEZE':
          return <Badge variant="destructive" className="gap-1 font-black"><Shield className="h-3 w-3"/> حظر {log.freezeType === 'behavioral' ? 'أمني' : 'مالي'}</Badge>;
      case 'UNFREEZE':
          return <Badge className="bg-green-100 text-green-800 border-green-200 gap-1 font-black"><Shield className="h-3 w-3"/> فك الحظر</Badge>;
      case 'VAULT_ACCESS_GRANTED':
          return <Badge variant="secondary" className="bg-slate-900 text-white gap-1"><ShieldAlert className="h-3 w-3"/> وصول للخزنة</Badge>;
      case 'MARKET_OPENED':
          return <Badge className="bg-primary/10 text-primary border-primary/20 gap-1 font-black"><ShieldCheck className="h-3 w-3"/> افتتاح سوق</Badge>;
      default:
          return <Badge variant="outline">{log.action}</Badge>;
  }
};

export default function JudicialHubPage() {
  const firestore = useFirestore();
  const { isAdmin } = useAdmin();
  const locale = useLocale();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // [PROTOCOL 55]: Arterial Tab Memory
  const activeTab = searchParams.get('tab') || 'logs';
  const categoryFilter = searchParams.get('cat') || 'ALL';
  const searchTerm = searchParams.get('q') || '';

  const handleTabChange = useCallback((val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', val);
    router.replace(`${pathname}?${params.toString()}`);
  }, [router, pathname, searchParams]);

  const setCategoryFilter = useCallback((val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (val === 'ALL') params.delete('cat');
    else params.set('cat', val);
    router.replace(`${pathname}?${params.toString()}`);
  }, [router, pathname, searchParams]);

  const setSearchTerm = useCallback((val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!val) params.delete('q');
    else params.set('q', val);
    router.replace(`${pathname}?${params.toString()}`);
  }, [router, pathname, searchParams]);

  const logsQuery = useMemoFirebase(() => {
    if (!firestore || !isAdmin) return null;
    
    const constraints: any[] = [orderBy('timestamp', 'desc'), limit(150)];
    
    if (categoryFilter === 'FIELD_MGMT') {
        constraints.unshift(where('action', 'in', ['FREEZE', 'UNFREEZE']));
    } else if (categoryFilter === 'FINANCE') {
        constraints.unshift(where('action', 'in', ['PRICING_UPDATE', 'MARKET_OPENED']));
    } else if (categoryFilter === 'SECURITY') {
        constraints.unshift(where('action', 'in', ['VAULT_ACCESS_GRANTED', 'VAULT_ACCESS_DENIED']));
    }

    return query(collection(firestore, 'admin_logs'), ...constraints);
  }, [firestore, isAdmin, categoryFilter]);

  const { data: rawLogs, isLoading: isLoadingLogs } = useCollection<AdminLog>(logsQuery);
  
  const logs = useMemo(() => {
    if (!rawLogs) return [];
    if (!searchTerm) return rawLogs;
    const q = searchTerm.toLowerCase();
    return rawLogs.filter(log => 
        log.reason?.toLowerCase().includes(q) || 
        log.adminEmail?.toLowerCase().includes(q) || 
        log.targetUserId?.toLowerCase().includes(q) ||
        log.action?.toLowerCase().includes(q)
    );
  }, [rawLogs, searchTerm]);

  return (
    <div className="space-y-6 animate-in fade-in duration-700 p-2 md:p-4" dir="rtl">
      
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3 text-slate-900">
            <History className="h-8 w-8 text-primary" />
            ديوان العدالة والسجل القانوني
          </h1>
          <p className="text-muted-foreground text-sm mt-1 font-bold">
            المركز الموحد لتوثيق الهوية وتتبع الأثر الجنائي للكوادر [SC-806 V3.3].
          </p>
        </div>
      </header>

      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-2 h-14 bg-muted/50 border p-1 rounded-xl shadow-inner mb-6">
          <TabsTrigger value="logs" className="font-black gap-2 text-sm data-[state=active]:bg-primary data-[state=active]:text-white transition-all">
            <Activity className="h-4 w-4" /> رادار الرقابة الجنائية
          </TabsTrigger>
          <TabsTrigger value="staff" className="font-black gap-2 text-sm data-[state=active]:bg-primary data-[state=active]:text-white transition-all">
            <Fingerprint className="h-4 w-4" /> السجل المدني والوظيفي
          </TabsTrigger>
        </TabsList>

        <TabsContent value="logs" className="animate-in slide-in-from-bottom-2 duration-500 m-0">
          <Card className="border-0 shadow-2xl overflow-hidden bg-card/50 backdrop-blur-md">
            <CardHeader className="bg-muted/30 border-b p-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="text-right">
                    <CardTitle className="flex items-center justify-start gap-3 text-lg font-black text-slate-900">
                        <History className="h-5 w-5 text-primary"/>
                        سجل القرارات السيادية
                    </CardTitle>
                    <CardDescription className="text-xs font-bold text-muted-foreground">
                        توثيق تاريخي جزيئي لكافة الإجراءات المتخذة في الميدان.
                    </CardDescription>
                </div>
                
                <div className="flex items-center gap-2 bg-background p-1.5 rounded-xl border shadow-sm w-full md:w-auto">
                    <Filter className="h-4 w-4 text-primary mr-2" />
                    <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                        <SelectTrigger className="w-full md:w-[220px] border-0 focus:ring-0 font-black text-xs h-9">
                            <SelectValue placeholder="توجيه التفتيش" />
                        </SelectTrigger>
                        <SelectContent align="end">
                            <SelectItem value="ALL" className="font-bold text-right">🌍 السجل العام الشامل</SelectItem>
                            <div className="h-px bg-muted my-1" />
                            <SelectItem value="FIELD_MGMT" className="font-black text-emerald-600 text-right">🛡️ فلتر إدارة الميدان</SelectItem>
                            <SelectItem value="FINANCE" className="font-black text-blue-600 text-right">🏦 فلتر المالية والخزينة</SelectItem>
                            <SelectItem value="SECURITY" className="font-black text-slate-900 text-right">🔑 فلتر الأمان والوصول</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              <div className="p-4 border-b bg-muted/10 flex flex-col md:flex-row items-center gap-4">
                  <div className="flex-1 relative w-full">
                      <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        placeholder="بحث استخباري..." 
                        className="pr-10 h-11 bg-background border-primary/10 shadow-inner font-bold text-right"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                  </div>
              </div>

              <div className="overflow-x-auto">
                <Table>
                    <TableHeader className="bg-muted/10 text-right">
                    <TableRow>
                        <TableHead className="w-[160px] py-4 text-right">نوع الإجراء</TableHead>
                        <TableHead className="text-right">الهدف</TableHead>
                        <TableHead className="text-right">السبب الموثق</TableHead>
                        <TableHead className="text-right">المنفذ</TableHead>
                        <TableHead className="text-right">التوقيت</TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {isLoadingLogs ? (
                        [...Array(8)].map((_, i) => (
                            <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-10 w-full" /></TableCell></TableRow>
                        ))
                    ) : logs.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={5} className="text-center h-48 opacity-30">
                                <div className="flex flex-col items-center justify-center gap-2">
                                    <FileText className="h-10 w-10" />
                                    <span className="font-bold">لا توجد سجلات.</span>
                                </div>
                            </TableCell>
                        </TableRow>
                    ) : (
                        logs.map(log => (
                            <Dialog key={log.id}>
                                <DialogTrigger asChild>
                                    <TableRow className="cursor-pointer hover:bg-primary/5 transition-colors group text-right">
                                        <TableCell className="text-right">{getActionBadge(log)}</TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex flex-col items-end">
                                                <span className="font-black text-xs text-foreground">
                                                    {log.snapshot?.userEmail || log.targetUserId}
                                                </span>
                                                <span className="font-mono text-[10px] text-muted-foreground truncate max-w-[120px]">{log.targetUserId}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-xs font-bold text-muted-foreground max-w-[200px] truncate italic text-right">
                                            {log.reason}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex flex-col items-end">
                                                <span className="font-black text-[10px] text-primary">{log.adminEmail?.split('@')[0] || 'المسؤول'}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-mono text-[10px] whitespace-nowrap text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                {formatDate(log.timestamp, 'd MMM yyyy, h:mm a', locale)}
                                                <ScanEye className="h-4 w-4 opacity-0 group-hover:opacity-100 text-primary transition-opacity" />
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                </DialogTrigger>
                                <DialogContent className="max-w-2xl bg-card border-2 border-primary/20 shadow-2xl" dir="rtl">
                                    <DialogHeader className="text-right">
                                        <DialogTitle className="flex items-center justify-start gap-2 text-xl font-black">
                                            <ShieldAlert className="h-6 w-6 text-primary" />
                                            تفاصيل القرار السيادي
                                        </DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-6 py-4 text-right">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="bg-muted/30 p-4 rounded-xl border border-dashed text-right">
                                                <p className="text-[10px] font-black text-muted-foreground mb-1">المُنفذ</p>
                                                <p className="text-sm font-black text-primary">{log.adminEmail || 'النظام'}</p>
                                            </div>
                                            <div className="bg-muted/30 p-4 rounded-xl border border-dashed text-right">
                                                <p className="text-[10px] font-black text-muted-foreground mb-1">الهدف</p>
                                                <p className="text-sm font-black">{log.targetUserId}</p>
                                            </div>
                                        </div>
                                        <div className="bg-primary/5 p-5 rounded-2xl border border-primary/20 text-right">
                                            <h4 className="text-xs font-black text-primary mb-2 flex items-center justify-start gap-2"><Info className="h-4 w-4"/> الحيثيات</h4>
                                            <p className="text-sm leading-relaxed font-bold italic">{log.reason}</p>
                                        </div>
                                        {log.snapshot && (
                                            <div className="bg-black/90 p-5 rounded-2xl border border-emerald-500/20 overflow-x-auto shadow-inner ltr">
                                                <pre className="text-[11px] text-emerald-400 font-mono leading-relaxed">
                                                    {JSON.stringify(log.snapshot, null, 2)}
                                                </pre>
                                            </div>
                                        )}
                                    </div>
                                </DialogContent>
                            </Dialog>
                        ))
                    )}
                    </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="staff" className="animate-in zoom-in-95 duration-500 m-0">
          <StaffPage />
        </TabsContent>
      </Tabs>
    </div>
  );
}
