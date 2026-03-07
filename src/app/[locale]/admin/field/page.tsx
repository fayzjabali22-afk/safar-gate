
'use client';

import { useMemo } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Shield, ShieldAlert, Users, Gavel, UserX, AlertTriangle } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/formatters';
import { useLocale } from 'next-intl';

/**
 * @page FieldCommandPage
 * @description THE REINFORCED COMMAND CENTER (SC-710)
 * [SC-710]: Merging Justice Mechanisms and Field Integrity.
 */
export default function FieldCommandPage() {
  const firestore = useFirestore();
  const locale = useLocale();

  // Pulling Audit Logs as the primary Field Intelligence source
  const fieldIntelQuery = useMemo(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'admin_logs'), orderBy('timestamp', 'desc'), limit(15));
  }, [firestore]);

  const { data: recentActions, isLoading } = useCollection(fieldIntelQuery);

  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-700" dir="rtl">
      <header className="flex justify-between items-center border-b pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
            <Shield className="h-8 w-8 text-destructive" />
            إدارة الميدان والعدالة
          </h1>
          <p className="text-muted-foreground text-sm mt-1">غرفة العمليات المركزية لإنفاذ الدستور وتقييد المتلاعبين.</p>
        </div>
        <div className="bg-destructive/10 px-4 py-2 rounded-xl border border-destructive/20 flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-destructive animate-pulse" />
          <span className="text-xs font-black text-destructive uppercase">High Alert Mode</span>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-destructive/5 border-destructive/10">
          <CardHeader className="pb-2 text-xs font-bold text-destructive flex flex-row items-center justify-between">
            العدالة الناجزة
            <Gavel className="h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-destructive">إنفاذ فوري</div>
            <p className="text-[10px] text-muted-foreground mt-1">إلغاء رحلات وتجميد حسابات بنبضة واحدة.</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-2xl bg-card">
        <CardHeader className="bg-muted/30 border-b">
          <CardTitle className="text-lg font-black flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            آخر الإجراءات الرقابية
          </CardTitle>
          <CardDescription>سجل القرارات الميدانية المتخذة من قبل الكوادر السيادية.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 space-y-4"><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">الإجراء</TableHead>
                  <TableHead className="text-right">الهدف</TableHead>
                  <TableHead className="text-right">السبب الموثق</TableHead>
                  <TableHead className="text-right">التوقيت</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentActions?.map((log: any) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      <Badge variant={log.action === 'FREEZE' ? 'destructive' : 'outline'}>
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs font-mono">{log.targetUserId}</TableCell>
                    <TableCell className="text-xs max-w-xs truncate">{log.reason}</TableCell>
                    <TableCell className="text-[10px] font-mono">{formatDate(log.timestamp, 'HH:mm - dd/MM', locale)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="bg-amber-50/5 border border-amber-500/20 p-6 rounded-2xl flex items-start gap-4">
        <div className="bg-amber-500/10 p-3 rounded-full"><AlertTriangle className="h-6 w-6 text-amber-600" /></div>
        <div className="space-y-1">
          <h4 className="font-black text-amber-600">تنبيه حصانة الميدان</h4>
          <p className="text-xs text-muted-foreground leading-relaxed">
            أيها القائد، تمَّ تفعيل بروتوكول "براءة الذمة"؛ كافة العمليات هنا موثقة في السجل الجنائي الدائم ولا يمكن حذفها لضمان الشفافية المطلقة أمام المالك.
          </p>
        </div>
      </div>
    </div>
  );
}
