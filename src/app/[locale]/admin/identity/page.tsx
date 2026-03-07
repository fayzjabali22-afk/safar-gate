
'use client';

import { useMemo } from 'react';
import { useFirestore, useCollection } from '@/firebase';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Fingerprint, ShieldCheck, UserCheck, ShieldAlert, KeyRound, Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

/**
 * @page IdentityManagementPage
 * @description THE REINFORCED PERSONNEL REGISTRY (SC-710)
 * [SC-710]: Exposing Staff Hierarchy and Permissions for the Owner.
 */
export default function IdentityManagementPage() {
  const firestore = useFirestore();

  const staffQuery = useMemo(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'staff_registry'), orderBy('createdAt', 'desc'), limit(50));
  }, [firestore]);

  const { data: staff, isLoading } = useCollection(staffQuery);

  return (
    <div className="space-y-6 animate-in fade-in duration-700" dir="rtl">
      <header className="border-b pb-6">
        <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
          <Fingerprint className="h-8 w-8 text-primary" />
          إدارة الهوية والكوادر
        </h1>
        <p className="text-muted-foreground text-sm mt-1">السجل المدني والوظيفي لكافة حاملي مفاتيح القلعة [SC-710].</p>
      </header>

      <Card className="border-0 shadow-xl bg-card">
        <CardHeader className="bg-muted/30 border-b">
          <CardTitle className="text-lg font-black flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            سجل الرتب السيادية
          </CardTitle>
          <CardDescription>قائمة الموظفين بوضعياتهم الأمنية وصلاحياتهم النشطة.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 space-y-4"><Loader2 className="h-8 w-8 animate-spin mx-auto opacity-20" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/10">
                  <TableHead className="text-right">الموظف</TableHead>
                  <TableHead className="text-right">الرتبة</TableHead>
                  <TableHead className="text-center">الوضعية الأمنية</TableHead>
                  <TableHead className="text-right">المعرف الرقمي</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff?.map((s: any) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-black text-sm">{s.fullName}</span>
                        <span className="text-[10px] text-muted-foreground font-mono">{s.email}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="uppercase font-mono text-[10px] tracking-widest">{s.role}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      {s.isActive ? (
                        <Badge className="bg-green-600/10 text-green-600 border-green-600/20">نشط وصالح</Badge>
                      ) : (
                        <Badge variant="destructive">مجمد إدارياً</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs font-mono opacity-50">{s.authUid?.slice(0, 12)}...</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-primary/10 bg-primary/5">
          <CardHeader><CardTitle className="text-sm font-black flex items-center gap-2"><KeyRound className="h-4 w-4" /> بروتوكول تصفير المفاتيح</CardTitle></CardHeader>
          <CardContent className="text-xs text-muted-foreground leading-relaxed">
            لا يحق لأي كادر تغيير كلمات المرور أو الأختام المشفرة إلا من خلال بوابة إدارة الهوية. المالك وحده يملك صلاحية "التصفير القسري" (Hard Reset).
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
