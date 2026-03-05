'use client';

import { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useDoc, useFirestore, useCollection } from '@/firebase';
import { doc, collection, query, where, orderBy, limit } from 'firebase/firestore';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ArrowRight, 
  User, 
  Briefcase, 
  DollarSign, 
  ShieldCheck, 
  Fingerprint, 
  Mail, 
  Phone, 
  Calendar,
  Activity,
  Lock,
  Loader2,
  Table as TableIcon,
  Clock,
  History
} from 'lucide-react';
import { type Staff, PERMISSION_MATRIX } from '@/types/staff';
import { type StaffLedgerEntry, type StaffTimesheet } from '@/lib/data';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/formatters';
import { useLocale } from 'next-intl';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

/**
 * @page StaffProfileDetail
 * @description THE REINFORCED SOVEREIGN DOSSIER (SC-669-INTEGRATED)
 * [SC-669]: Re-integrated the HR Ledger and Timesheet structures into the UI.
 * Protocol 30: Multi-collection synchronization for financial integrity.
 */
export default function StaffProfilePage() {
  const { id } = useParams();
  const router = useRouter();
  const locale = useLocale();
  const firestore = useFirestore();
  const { profile: adminProfile } = useUserProfile();

  const staffRef = useMemo(() => {
    if (!firestore || !id) return null;
    return doc(firestore, 'staff_registry', id as string);
  }, [firestore, id]);

  const { data: staff, isLoading } = useDoc<Staff>(staffRef);

  // [SC-669] ARTERIAL SYNC: Fetch Ledger Entries for this staff
  const ledgerQuery = useMemo(() => {
    if (!firestore || !id) return null;
    return query(
        collection(firestore, 'staff_ledger'),
        where('staffId', '==', id),
        orderBy('createdAt', 'desc'),
        limit(10)
    );
  }, [firestore, id]);
  const { data: ledgerEntries, isLoading: loadingLedger } = useCollection<StaffLedgerEntry>(ledgerQuery);

  // [SC-669] ARTERIAL SYNC: Fetch Timesheet records
  const timesheetQuery = useMemo(() => {
    if (!firestore || !id) return null;
    return query(
        collection(firestore, 'staff_timesheets'),
        where('staffId', '==', id),
        orderBy('date', 'desc'),
        limit(10)
    );
  }, [firestore, id]);
  const { data: timesheetEntries, isLoading: loadingTimes } = useCollection<StaffTimesheet>(timesheetQuery);

  // Protocol 30: Security Check for Financial Tab
  const canSeeFinancials = adminProfile?.role === 'owner' || adminProfile?.permissions?.financeVault;

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary opacity-20" />
      </div>
    );
  }

  if (!staff) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-muted-foreground font-bold">عذراً، لم يتم العثور على ملف هذا الكادر في السجل المدني.</p>
        <Button onClick={() => router.back()}>العودة للسجل</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500" dir="rtl">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => router.back()} className="rounded-full">
          <ArrowRight className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-black tracking-tight">{staff.fullName}</h1>
          <p className="text-xs text-muted-foreground">الملف المهني السيادي • {staff.role.toUpperCase()}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar: Status Summary */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-primary/10 overflow-hidden">
            <div className={cn(
              "h-2",
              staff.isActive ? "bg-green-500" : "bg-destructive"
            )} />
            <CardContent className="pt-6 text-center space-y-4">
              <div className="mx-auto w-20 h-20 bg-muted rounded-full flex items-center justify-center border-2 border-dashed border-primary/20">
                <User className="h-10 w-10 text-primary/40" />
              </div>
              <div>
                <Badge variant={staff.isActive ? "default" : "destructive"} className="mb-1">
                  {staff.isActive ? "نشط وصالح" : "مجمد إدارياً"}
                </Badge>
                <p className="text-[10px] text-muted-foreground font-mono">{staff.id}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div className="p-2 bg-muted/30 rounded border">
                  <p className="text-[8px] uppercase font-black text-muted-foreground">طبيعة العمل</p>
                  <p className="text-[10px] font-bold">{staff.workType}</p>
                </div>
                <div className="p-2 bg-muted/30 rounded border">
                  <p className="text-[8px] uppercase font-black text-muted-foreground">نظام الأجر</p>
                  <p className="text-[10px] font-bold">{staff.paymentSystem}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content: Tabs */}
        <div className="lg:col-span-3">
          <Tabs defaultValue="identity" className="w-full">
            <TabsList className="grid w-full grid-cols-3 h-12 bg-muted/50 border p-1 rounded-xl">
              <TabsTrigger value="identity" className="font-bold gap-2">
                <Fingerprint className="h-4 w-4" /> الهوية
              </TabsTrigger>
              <TabsTrigger value="financials" className="font-bold gap-2" disabled={!canSeeFinancials}>
                <DollarSign className="h-4 w-4" /> {canSeeFinancials ? "المالية" : "محظور"}
              </TabsTrigger>
              <TabsTrigger value="permissions" className="font-bold gap-2">
                <ShieldCheck className="h-4 w-4" /> الصلاحيات
              </TabsTrigger>
            </TabsList>

            {/* 1. IDENTITY TAB */}
            <TabsContent value="identity" className="mt-6 animate-in slide-in-from-bottom-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <User className="h-5 w-5 text-primary" /> البيانات الشخصية والمهنية
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex justify-between border-b pb-2">
                      <span className="text-muted-foreground text-sm flex items-center gap-2"><Fingerprint className="h-3 w-3"/> الرقم الوطني</span>
                      <span className="font-bold">{staff.nationalId}</span>
                    </div>
                    <div className="flex justify-between border-b pb-2">
                      <span className="text-muted-foreground text-sm flex items-center gap-2"><Mail className="h-3 w-3"/> البريد السيادي</span>
                      <span className="font-mono text-xs">{staff.email}</span>
                    </div>
                    <div className="flex justify-between border-b pb-2">
                      <span className="text-muted-foreground text-sm flex items-center gap-2"><Phone className="h-3 w-3"/> الهاتف</span>
                      <span className="font-mono">{staff.phoneNumber || "غير مسجل"}</span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between border-b pb-2">
                      <span className="text-muted-foreground text-sm flex items-center gap-2"><Briefcase className="h-3 w-3"/> الرتبة</span>
                      <Badge variant="outline" className="uppercase text-[10px]">{staff.role}</Badge>
                    </div>
                    <div className="flex justify-between border-b pb-2">
                      <span className="text-muted-foreground text-sm flex items-center gap-2"><Calendar className="h-3 w-3"/> تاريخ التجنيد</span>
                      <span className="font-bold text-sm">{formatDate(staff.createdAt, 'dd MMMM yyyy', locale)}</span>
                    </div>
                    <div className="flex justify-between border-b pb-2">
                      <span className="text-muted-foreground text-sm flex items-center gap-2"><Activity className="h-3 w-3"/> المرجع السحابي</span>
                      <span className="font-mono text-[9px] text-primary truncate max-w-[150px]">{staff.authUid}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* [SC-669] Work Tracking Section */}
              <Card className="border-dashed border-primary/20 bg-muted/10">
                <CardHeader>
                    <CardTitle className="text-sm font-black flex items-center gap-2">
                        <Clock className="h-4 w-4 text-primary" /> سجل الدوام (آخر 10 أيام)
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-muted/30">
                            <TableRow>
                                <TableHead className="text-right text-[10px] uppercase">التاريخ</TableHead>
                                <TableHead className="text-right text-[10px] uppercase">الساعات</TableHead>
                                <TableHead className="text-right text-[10px] uppercase">المهمة</TableHead>
                                <TableHead className="text-right text-[10px] uppercase">الحالة</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingTimes ? (
                                <TableRow><TableCell colSpan={4} className="text-center py-4"><Loader2 className="h-4 w-4 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                            ) : !timesheetEntries || timesheetEntries.length === 0 ? (
                                <TableRow><TableCell colSpan={4} className="text-center py-8 text-xs text-muted-foreground">لا توجد سجلات دوام موثقة حالياً.</TableCell></TableRow>
                            ) : timesheetEntries.map((entry) => (
                                <TableRow key={entry.id}>
                                    <TableCell className="text-[10px] font-bold">{entry.date}</TableCell>
                                    <TableCell className="text-[10px] font-mono">{entry.hours} س</TableCell>
                                    <TableCell className="text-[10px] truncate max-w-[150px]">{entry.task}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="text-[8px] h-4">{entry.status}</Badge>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* 2. FINANCIALS TAB (SECURED) */}
            <TabsContent value="financials" className="mt-6 animate-in slide-in-from-bottom-2 space-y-6">
              <Card className="border-amber-500/20 bg-amber-50/5">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2 text-amber-600">
                    <DollarSign className="h-5 w-5" /> الخزنة التعاقدية
                  </CardTitle>
                  <CardDescription>هذه البيانات مشفرة ولا تظهر إلا للمصرح لهم بالعبور المالي.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                    <div className="p-4 bg-background border rounded-xl shadow-sm">
                      <p className="text-[10px] font-black text-muted-foreground uppercase mb-1">نظام الدفع</p>
                      <p className="text-sm font-bold text-primary">
                        {staff.paymentSystem === 'monthly' ? 'راتب شهري' : staff.paymentSystem === 'hourly' ? 'نظام الساعات' : 'عمولة فقط'}
                      </p>
                    </div>
                    <div className="p-4 bg-background border rounded-xl shadow-sm">
                      <p className="text-[10px] font-black text-muted-foreground uppercase mb-1">القيمة الأساسية</p>
                      <p className="text-xl font-black">
                        {staff.paymentSystem === 'monthly' ? staff.baseSalary : staff.hourlyRate || 0} 
                        <span className="text-[10px] mr-1">{staff.currency}</span>
                      </p>
                    </div>
                    <div className="p-4 bg-background border rounded-xl shadow-sm">
                      <p className="text-[10px] font-black text-muted-foreground uppercase mb-1">التكلفة السنوية</p>
                      <p className="text-sm font-bold text-muted-foreground">
                        {staff.paymentSystem === 'monthly' ? ((staff.baseSalary || 0) * 12).toFixed(2) : '--'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* [SC-669] THE FINANCIAL LEDGER: Real Evidence of built constraints */}
              <Card className="border-amber-500/10 bg-card">
                <CardHeader className="bg-amber-500/5 border-b border-amber-500/10">
                    <CardTitle className="text-sm font-black flex items-center gap-2 text-amber-700">
                        <History className="h-4 w-4" /> سجل السندات المالية (Ledger)
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/20">
                                <TableHead className="text-right text-[10px]">نوع السند</TableHead>
                                <TableHead className="text-right text-[10px]">المبلغ</TableHead>
                                <TableHead className="text-right text-[10px]">التاريخ</TableHead>
                                <TableHead className="text-right text-[10px]">الحالة</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingLedger ? (
                                <TableRow><TableCell colSpan={4} className="text-center py-4"><Loader2 className="h-4 w-4 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                            ) : !ledgerEntries || ledgerEntries.length === 0 ? (
                                <TableRow><TableCell colSpan={4} className="text-center py-8 text-xs text-muted-foreground">لا توجد حركة مالية موثقة لهذا الكادر.</TableCell></TableRow>
                            ) : ledgerEntries.map((entry) => (
                                <TableRow key={entry.id} className="hover:bg-amber-50/20">
                                    <TableCell className="text-[10px] font-bold uppercase">{entry.type}</TableCell>
                                    <TableCell className="text-[10px] font-black text-amber-700">{entry.amount} {entry.currency}</TableCell>
                                    <TableCell className="text-[10px] text-muted-foreground">{formatDate(entry.createdAt, 'dd/MM/yyyy', locale)}</TableCell>
                                    <TableCell>
                                        <Badge variant={entry.status === 'paid' ? 'default' : 'outline'} className="text-[8px] h-4">
                                            {entry.status === 'paid' ? 'تم الصرف' : 'معلق'}
                                        </Badge>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* 3. PERMISSIONS TAB */}
            <TabsContent value="permissions" className="mt-6 animate-in slide-in-from-bottom-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-primary" /> مصفوفة الصلاحيات المفوضة
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {PERMISSION_MATRIX.map((perm) => {
                      const hasPerm = (staff.permissions as any)[perm.id];
                      return (
                        <div key={perm.id} className={cn(
                          "flex items-center gap-3 p-3 rounded-xl border transition-all",
                          hasPerm ? "bg-primary/5 border-primary/20 opacity-100" : "bg-muted/20 opacity-40 grayscale"
                        )}>
                          <div className={cn(
                            "p-2 rounded-full",
                            hasPerm ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                          )}>
                            <perm.icon className="h-4 w-4" />
                          </div>
                          <div className="flex-1">
                            <p className="text-xs font-bold">{perm.label}</p>
                            <p className="text-[9px] text-muted-foreground">{perm.desc}</p>
                          </div>
                          {hasPerm && <ShieldCheck className="h-4 w-4 text-primary" />}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
