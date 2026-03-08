'use client';

import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Fingerprint, ShieldCheck, Loader2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

/**
 * @page IdentityManagementPage
 * @description THE REINFORCED PERSONNEL REGISTRY (SC-806 V2.6)
 * [SC-806 V2.6]: Enforced Memoization for Registry Stability.
 */
export default function IdentityManagementPage() {
  const firestore = useFirestore();

  const staffQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'staff_registry'), orderBy('createdAt', 'desc'), limit(50));
  }, [firestore]);

  const { data: staff, isLoading } = useCollection(staffQuery);

  return (
    <div className="space-y-6 animate-in fade-in duration-700" dir="rtl">
      <header className="border-b pb-6">
        <h1 className="text-3xl font-black tracking-tight flex items-center gap-3 text-foreground">
          <Fingerprint className="h-8 w-8 text-primary" />
          إدارة الهوية والكوادر
        </h1>
        <p className="text-muted-foreground text-sm mt-1">السجل المدني والوظيفي لكافة حاملي مفاتيح القلعة [SC-806 V2.6].</p>
      </header>

      <Card className="border-0 shadow-xl bg-card">
        <CardHeader className="bg-muted/30 border-b">
          <CardTitle className="text-lg font-black flex items-center gap-2 text-foreground">
            <ShieldCheck className="h-5 w-5 text-primary" />
            سجل الرتب السيادية
          </CardTitle>
          <CardDescription>قائمة الموظفين بوضعياتهم الأمنية وصلاحياتهم.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto opacity-20" /></div>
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
                  <TableRow key={s.id} className="hover:bg-muted/5 transition-colors">
                    <TableCell>
                      <div className="flex flex-col text-right">
                        <span className="font-black text-sm text-foreground">{s.fullName}</span>
                        <span className="text-[10px] text-muted-foreground font-mono">{s.email}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="outline" className="uppercase font-mono text-[10px] tracking-widest">{s.role}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      {s.isActive ? (
                        <Badge className="bg-green-600/10 text-green-600 border-green-600/20">نشط وصالح</Badge>
                      ) : (
                        <Badge variant="destructive">مجمد إدارياً</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right text-xs font-mono opacity-50">{s.authUid?.slice(0, 12)}...</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
