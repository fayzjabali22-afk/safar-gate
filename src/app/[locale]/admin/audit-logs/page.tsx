'use client';
import { useMemo, useState, useCallback, useEffect } from 'react';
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
  Filter, Shield, Search, ArrowRight, ShieldCheck 
} from 'lucide-react';
import { useFirestore, useCollection } from '@/firebase';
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
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

/**
 * @page AuditLogsPage
 * @description THE REINFORCED ARTERIAL RADAR (DIAMOND STERILIZED - SC-720)
 * [SC-720]: Enhanced Arterial Persistence. Returns carry full context.
 * Protocol 16: Sterilized. Pure memoized filters.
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

export default function AuditLogsPage() {
  const firestore = useFirestore();
  const { isAdmin, isLoading: isAdminLoading } = useAdmin();
  const locale = useLocale();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('cat') || 'ALL');
  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');

  useEffect(() => {
    setCategoryFilter(searchParams.get('cat') || 'ALL');
    setSearchTerm(searchParams.get('q') || '');
  }, [searchParams]);

  const logsQuery = useMemo(() => {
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

  const isLoading = isAdminLoading || isLoadingLogs;
  
  const safeFormatTimestamp = useCallback((timestamp: any) => {
    if (!timestamp?.toDate) return 'الآن';
    return formatDate(timestamp.toDate(), 'd MMM yyyy, h:mm a', locale);
  }, [locale]);

  // [SC-720] ARTERIAL BACK: Return to Radar preserving full context
  const handleReturnToRadar = useCallback(() => {
    const memory = localStorage.getItem('safar_admin_geo_memory') || 'all';
    const params = new URLSearchParams();
    if (searchTerm) params.set('q', searchTerm);
    if (memory !== 'all') params.set('country', memory);
    router.push(`/admin/field?${params.toString()}`);
  }, [searchTerm, router]);

  return (
    <div className="space-y-6 animate-in fade-in duration-700 p-2 md:p-4" dir="rtl">
      <Card className="border-0 shadow-2xl overflow-hidden bg-card/50 backdrop-blur-md">
        <CardHeader className="bg-muted/30 border-b p-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="text-right">
                <CardTitle className="flex items-center justify-start gap-3 text-2xl font-black text-slate-900">
                    <Activity className="h-8 w-8 text-primary animate-pulse"/>
                    سجل الرقابة والعدالة الفوري
                </CardTitle>
                <CardDescription className="text-sm font-bold mt-1 text-muted-foreground">
                    توثيق تاريخي جزيئي لكافة الإجراءات السيادية والمالية [Sterilized Audit].
                </CardDescription>
            </div>
            
            <div className="flex items-center gap-2 bg-background p-1.5 rounded-xl border shadow-sm w-full md:w-auto ring-primary/10 focus-within:ring-2 transition-all">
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
                    placeholder="بحث استخباري في سجلات الحظر والاعتمادات..." 
                    className="pr-10 h-11 bg-background border-primary/10 shadow-inner font-bold text-right"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
              </div>
              
              <Button variant="outline" className="gap-2 font-black text-emerald-600 border-emerald-200" onClick={handleReturnToRadar}>
                  <ArrowRight className="h-4 w-4" />
                  الرؤية والإنفاذ في الرادار
              </Button>
          </div>

          <div className="overflow-x-auto">
            <Table>
                <TableHeader className="bg-muted/10 text-right">
                <TableRow>
                    <TableHead className="w-[160px] py-4 text-right">نوع الإجراء</TableHead>
                    <TableHead className="text-right">الهدف (المستهدف)</TableHead>
                    <TableHead className="text-right">السبب الموثق</TableHead>
                    <TableHead className="text-right">المنفذ</TableHead>
                    <TableHead className="text-right">التوقيت</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {isLoading ? (
                    [...Array(8)].map((_, i) => (
                        <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-10 w-full" /></TableCell></TableRow>
                    ))
                ) : logs.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={5} className="text-center h-48 opacity-30">
                            <div className="flex flex-col items-center justify-center gap-2">
                                <FileText className="h-10 w-10" />
                                <span className="font-bold">لا توجد سجلات تطابق فلترة الرادار الحالية.</span>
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
                                            <span className="font-black text-xs text-foreground flex items-center gap-1">
                                                {log.snapshot?.userEmail || log.targetUserId}
                                                {log.action === 'PRICING_UPDATE' ? <Coins className="h-3 w-3 text-blue-600"/> : <User className="h-3 w-3 text-primary"/>}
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
                                            <span className="font-mono text-[9px] text-muted-foreground opacity-50">{log.adminId.slice(0,8)}...</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-mono text-[10px] whitespace-nowrap text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            {safeFormatTimestamp(log.timestamp)}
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
                                <div className="space-y-6 py-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-muted/30 p-4 rounded-xl border border-dashed shadow-inner text-right">
                                            <p className="text-[10px] font-black uppercase text-muted-foreground mb-1">المنفذ ( المسؤول )</p>
                                            <p className="text-sm font-black text-primary">{log.adminEmail || 'مسؤول القلعة'}</p>
                                            <p className="text-[10px] font-mono opacity-50">{log.adminId}</p>
                                        </div>
                                        <div className="bg-muted/30 p-4 rounded-xl border border-dashed shadow-inner text-right">
                                            <p className="text-[10px] font-black uppercase text-muted-foreground mb-1">الهدف ( المعرف )</p>
                                            <p className="text-sm font-black">{log.targetUserId}</p>
                                            <p className="text-[10px] font-mono opacity-50 uppercase text-emerald-600 font-bold">{log.action}</p>
                                        </div>
                                    </div>
                                    <div className="bg-primary/5 p-5 rounded-2xl border border-primary/20 relative overflow-hidden shadow-sm text-right">
                                        <div className="absolute top-0 right-0 w-1 h-full bg-primary" />
                                        <h4 className="text-xs font-black text-primary mb-2 flex items-center justify-start gap-2"><Info className="h-4 w-4"/> الحيثيات الموثقة</h4>
                                        <p className="text-sm leading-relaxed font-bold italic">{log.reason}</p>
                                    </div>
                                    {log.snapshot && (
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <Badge variant="outline" className="text-[9px] font-mono">JSON SNAPSHOT</Badge>
                                                <h4 className="text-xs font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                                                    لقطة البيانات ( الحقيقة الجزيئية )
                                                    <ScanEye className="h-4 w-4 text-emerald-500" />
                                                </h4>
                                            </div>
                                            <div className="bg-black/90 p-5 rounded-2xl border border-emerald-500/20 overflow-x-auto shadow-inner ltr">
                                                <pre className="text-[11px] text-emerald-400 font-mono leading-relaxed">
                                                    {JSON.stringify(log.snapshot, null, 2)}
                                                </pre>
                                            </div>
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
    </div>
  );
}
