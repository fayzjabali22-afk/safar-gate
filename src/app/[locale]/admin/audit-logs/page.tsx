'use client';
import { useMemo } from 'react';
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
import { FileText, Activity, ShieldAlert, Coins, UserCog, User } from 'lucide-react';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/formatters';
import { useAdmin } from '@/hooks/use-admin';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { useLocale } from 'next-intl';
import { cn } from '@/lib/utils';

/**
 * @page AuditLogsPage
 * @description THE REINFORCED SOVEREIGN REGISTRY (SC-622-LINKAGE)
 * [SC-622]: Fixed Cross-Linkage. Now identifies Pricing vs Security actions with deep snapshots.
 */

interface AdminLog {
    id: string;
    action: 'FREEZE' | 'UNFREEZE' | 'PRICING_UPDATE';
    freezeType?: 'financial' | 'security' | 'behavioral';
    reason: string;
    targetUserId: string;
    adminId: string;
    adminEmail?: string;
    timestamp: any; 
    snapshot?: {
      old?: any;
      new?: any;
      adminEmail?: string;
      userEmail?: string;
    }
}

export default function AuditLogsPage() {
  const firestore = useFirestore();
  const { isAdmin, isLoading: isAdminLoading } = useAdmin();
  const router = useRouter();
  const locale = useLocale();

  const logsQuery = useMemo(() => {
    if (!firestore || !isAdmin) return null;
    return query(
      collection(firestore, 'admin_logs'),
      orderBy('timestamp', 'desc'),
      limit(50)
    );
  }, [firestore, isAdmin]);

  const { data: logs, isLoading: isLoadingLogs } = useCollection<AdminLog>(logsQuery);
  const isLoading = isAdminLoading || isLoadingLogs;
  
  const safeFormatTimestamp = (timestamp: any) => {
    if (!timestamp?.toDate) return 'الآن';
    return formatDate(timestamp.toDate(), 'd MMMM yyyy, h:mm a', locale);
  };

  const getActionBadge = (log: AdminLog) => {
    if (log.action === 'PRICING_UPDATE') {
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 gap-1"><Coins className="h-3 w-3"/> تعديل مالي</Badge>;
    }
    const isFreeze = log.action === 'FREEZE';
    const text = isFreeze ? `تجميد ${log.freezeType === 'financial' ? 'مالي' : 'أمني'}` : `فك ${log.freezeType === 'financial' ? 'مالي' : 'أمني'}`;
    return <Badge variant={isFreeze ? 'destructive' : 'default'} className={cn(!isFreeze && "bg-green-100 text-green-800 border-green-200")}>{text}</Badge>;
  }

  const renderTableBody = () => {
    if (isLoading) {
        return [...Array(8)].map((_, i) => (
            <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
        ));
    }
    
    if (!logs || logs.length === 0) {
        return (
            <TableRow>
                <TableCell colSpan={5} className="text-center h-48">
                    <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground opacity-30">
                        <FileText className="h-10 w-10" />
                        <span className="font-bold">لا توجد أي إجراءات سيادية مسجلة.</span>
                    </div>
                </TableCell>
            </TableRow>
        );
    }
    
    return logs.map(log => (
        <TableRow 
            key={log.id} 
            className="cursor-pointer hover:bg-muted/50 transition-colors"
            onClick={() => {
                if (log.action !== 'PRICING_UPDATE') router.push(`/admin/users/${log.targetUserId}`);
            }}
        >
            <TableCell>{getActionBadge(log)}</TableCell>
            <TableCell>
                <div className="flex flex-col">
                    <span className="font-black text-xs text-foreground flex items-center gap-1">
                        {log.action === 'PRICING_UPDATE' ? <Coins className="h-3 w-3 text-blue-600"/> : <User className="h-3 w-3 text-primary"/>}
                        {log.snapshot?.userEmail || log.targetUserId}
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground truncate max-w-[120px]">{log.targetUserId}</span>
                </div>
            </TableCell>
            <TableCell className="text-xs font-medium text-muted-foreground max-w-[200px] truncate">
                {log.reason}
            </TableCell>
            <TableCell>
                <div className="flex flex-col">
                    <span className="font-bold text-[10px]">{log.adminEmail || log.snapshot?.adminEmail || 'Admin'}</span>
                    <span className="font-mono text-[9px] text-muted-foreground">{log.adminId.slice(0,8)}...</span>
                </div>
            </TableCell>
            <TableCell className="font-mono text-[10px] whitespace-nowrap">{safeFormatTimestamp(log.timestamp)}</TableCell>
        </TableRow>
    ));
  }

  return (
    <Card className="border-0 shadow-xl overflow-hidden bg-card/50 backdrop-blur-md">
      <CardHeader className="bg-muted/30 border-b">
        <CardTitle className="flex items-center gap-2 text-xl font-black">
            <Activity className="h-6 w-6 text-primary animate-pulse"/>
            سجل الرقابة والعدالة الفوري
        </CardTitle>
        <CardDescription>
            توثيق تاريخي لكافة الإجراءات السيادية والمالية المتخذة داخل القلعة.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader className="bg-muted/10">
            <TableRow>
              <TableHead className="w-[120px]">الإجراء</TableHead>
              <TableHead>الهدف</TableHead>
              <TableHead>السبب الموثق</TableHead>
              <TableHead>المنفذ</TableHead>
              <TableHead>التوقيت</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {renderTableBody()}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
