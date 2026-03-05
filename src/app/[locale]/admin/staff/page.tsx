
'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ShieldAlert, User, Loader2, ShieldCheck, Mail, Fingerprint, Activity, Ban, CheckCircle2, RefreshCw, Eye } from 'lucide-react';
import { AddStaffDialog } from '@/components/admin/staff/add-staff-dialog';
import { useFirestore } from '@/firebase';
import { StaffService } from '@/services/staff-service';
import { type Staff, PERMISSION_MATRIX } from '@/types/staff';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';

/**
 * @page StaffRegistry
 * @description THE LIVE CIVIL RECORD (SC-644-FINAL-STERILIZED)
 * [SC-644]: Sterilized with useCallback to prevent memory leaks and redundant renders.
 * Protocol 55: Achievement Cycle complete.
 */
export default function StaffPage() {
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  const tError = useTranslations('errorDictionary');
  const tCommon = useTranslations('common');
  
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  // [PROTOCOL 16]: Memoized Registry Fetcher
  const fetchRegistry = useCallback(async () => {
    if (!firestore) return;
    setLoading(true);
    try {
      const data = await StaffService.getRegistry(firestore);
      setStaffList(data);
    } catch (error) {
      console.error("Registry Pulse Lost:", error);
    } finally {
      setLoading(false);
    }
  }, [firestore]);

  useEffect(() => {
    fetchRegistry();
  }, [fetchRegistry]);

  // [PROTOCOL 16]: Memoized Status Toggler
  const handleToggleStatus = useCallback(async (staff: Staff) => {
    if (!firestore) return;
    setProcessingId(staff.id);
    try {
      await StaffService.toggleStaffStatus(firestore, staff, staff.isActive);
      toast({ 
        title: tCommon('success'),
        description: `تم تحديث حالة الموظف ${staff.fullName} بنجاح.`
      });
      fetchRegistry(); 
    } catch (error: any) {
      toast({ 
          variant: "destructive", 
          title: tCommon('error'), 
          description: tError(error.message || 'DEFAULT') 
      });
    } finally {
      setProcessingId(null);
    }
  }, [firestore, fetchRegistry, toast, tCommon, tError]);

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
            <ShieldCheck className="h-8 w-8 text-primary" />
            سجل الكوادر البشرية
          </h1>
          <p className="text-muted-foreground text-sm">القيد المدني والوظيفي لموظفي القلعة (HR Sovereign Record).</p>
        </div>
        <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={fetchRegistry} disabled={loading}>
                <RefreshCw className={loading ? "animate-spin" : ""} />
            </Button>
            <AddStaffDialog onSuccess={fetchRegistry} />
        </div>
      </div>

      <Card className="border-0 shadow-md">
        <CardHeader className="bg-muted/30 border-b">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-primary" />
            <div>
                <CardTitle className="text-lg">القيد المدني والربط السحابي</CardTitle>
                <CardDescription>قائمة الموظفين المعتمدين بوضعياتهم الأمنية والوظيفية.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-32 gap-4">
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
              <p className="font-bold text-muted-foreground animate-pulse">جاري استحضار السجل المدني...</p>
            </div>
          ) : staffList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <User className="h-12 w-12 text-muted-foreground opacity-20 mb-4" />
              <h3 className="text-lg font-bold">السجل خالي حالياً</h3>
              <p className="text-sm text-muted-foreground">لم يتم تجنيد أي كادر حتى الآن.</p>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/10">
                <TableRow>
                  <TableHead className="text-right">الموظف</TableHead>
                  <TableHead className="text-right">الهوية والعبور</TableHead>
                  <TableHead className="text-center">الصلاحيات</TableHead>
                  <TableHead className="text-center">الحالة</TableHead>
                  <TableHead className="text-center">إجراء</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staffList.map((staff) => (
                  <TableRow key={staff.id} className="hover:bg-muted/5 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-primary/5 rounded-full flex items-center justify-center border border-primary/10">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-black text-sm">{staff.fullName}</p>
                          <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <Fingerprint className="h-3 w-3" /> {staff.nationalId}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5 text-xs font-mono text-primary font-bold">
                          <Mail className="h-3 w-3" /> {staff.email}
                        </div>
                        <p className="text-[9px] text-muted-foreground">الرتبة: <Badge variant="outline" className="text-[8px] h-4 uppercase">{staff.role}</Badge></p>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center gap-1 flex-wrap max-w-[220px] mx-auto">
                        {PERMISSION_MATRIX.map((p) => staff.permissions[p.id as keyof typeof staff.permissions] && (
                          <Badge key={p.id} variant="secondary" className="text-[9px] px-1.5 h-5 bg-primary/10 text-primary border-primary/20">
                            <Activity className="h-2 w-2 ml-1" />
                            {p.label}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={staff.isActive ? "default" : "destructive"} className="h-6">
                        {staff.isActive ? "نشط" : "مجمد"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center gap-2">
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          className="text-primary hover:bg-primary/10 h-8 w-8"
                          onClick={() => router.push(`/admin/staff/${staff.id}`)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className={staff.isActive ? "text-destructive hover:bg-destructive/10 h-8 w-8 p-0" : "text-green-600 hover:bg-green-50 h-8 w-8 p-0"}
                          onClick={() => handleToggleStatus(staff)}
                          disabled={processingId === staff.id}
                        >
                          {processingId === staff.id ? <Loader2 className="h-4 w-4 animate-spin" /> : 
                           staff.isActive ? <Ban className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                        </Button>
                      </div>
                    </TableCell>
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
