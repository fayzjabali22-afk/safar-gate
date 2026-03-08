'use client';

import { useState, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  ShieldCheck, User, Loader2, RefreshCw, Eye, 
  Search, Filter, Fingerprint, Mail, Ban, CheckCircle2,
  Zap, CreditCard, Activity, History
} from 'lucide-react';
import { AddStaffDialog } from '@/components/admin/staff/add-staff-dialog';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { StaffService } from '@/services/staff-service';
import { type Staff, PERMISSION_MATRIX } from '@/types/staff';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { formatDate } from '@/lib/formatters';
import { Input } from '@/components/ui/input';
import { useUserProfile } from '@/hooks/use-user-profile';
import { cn } from '@/lib/utils';

/**
 * @page StaffRegistry (The Golden Record)
 * @description THE REINFORCED SOVEREIGN HUB (FUSED - SC-806 V3.4)
 * [SC-806 V3.4]: White Theme Integration for consistent light mode UI.
 */
export default function StaffPage() {
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  const locale = useLocale();
  const searchParams = useSearchParams();
  const { checkPermission } = useUserProfile();
  const tError = useTranslations('errorDictionary');
  const tCommon = useTranslations('common');
  
  const [processingId, setProcessingId] = useState<string | null>(null);

  const searchTerm = searchParams.get('q') || '';

  const setSearchTerm = useCallback((val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!val) params.delete('q');
    else params.set('q', val);
    router.replace(`${window.location.pathname}?${params.toString()}`);
  }, [router, searchParams]);

  const staffQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return StaffService.getRegistryQuery(firestore);
  }, [firestore]);

  const { data: staffList, isLoading } = useCollection<Staff>(staffQuery);

  const filteredStaff = useMemo(() => {
    if (!staffList) return [];
    if (!searchTerm) return staffList;
    const q = searchTerm.toLowerCase();
    return staffList.filter(s => 
      s.fullName.toLowerCase().includes(q) || 
      s.email.toLowerCase().includes(q) || 
      s.nationalId.includes(q)
    );
  }, [staffList, searchTerm]);

  const handleToggleStatus = useCallback(async (staff: Staff) => {
    if (!firestore) return;
    setProcessingId(staff.id);
    try {
      await StaffService.toggleStaffStatus(firestore, staff, staff.isActive);
      toast({ title: tCommon('success'), description: "تمَّ تحديث الحالة الوجودية للكادر." });
    } catch (error: any) {
      toast({ variant: "destructive", title: tCommon('error'), description: tError(error.message || 'DEFAULT') });
    } finally {
      setProcessingId(null);
    }
  }, [firestore, toast, tCommon, tError]);

  const canSeeSensitiveData = checkPermission('securityAdmin');

  return (
    <div className="space-y-6 animate-in fade-in duration-700 bg-white">
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-1">
        <div className="text-right">
          <h2 className="text-lg font-black flex items-center gap-2 text-slate-900">
            <Fingerprint className="h-5 w-5 text-primary" />
            السجل الذهبي للكوادر
          </h2>
          <p className="text-xs font-bold text-slate-500">إدارة حاملي مفاتيح القلعة بختم الديوان الموحد.</p>
        </div>
        <AddStaffDialog />
      </div>

      <Card className="border-slate-200 bg-slate-50 shadow-sm">
          <CardContent className="p-4 flex items-center gap-4">
              <div className="flex items-center gap-2 text-primary font-black px-2 border-l border-slate-200 shrink-0">
                  <Filter className="h-5 w-5" /> الفرز
              </div>
              <div className="flex-1 relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input 
                    placeholder="ابحث بالاسم، البريد السيادي، أو الرقم الوطني..." 
                    className="pr-10 h-12 bg-white border-slate-200 shadow-sm font-bold text-slate-900"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
              </div>
          </CardContent>
      </Card>

      <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm bg-white">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-32 gap-4">
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
              <p className="font-bold text-slate-500 animate-pulse">جاري جلب القيد الذهبي...</p>
            </div>
          ) : filteredStaff.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <User className="h-12 w-12 text-slate-300 mb-4" />
              <h3 className="text-lg font-bold text-slate-900">لا توجد نتائج مطابقة لبحثك.</h3>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow className="border-slate-200">
                  <TableHead className="text-right py-4 text-slate-600 font-black">الموظف والرتبة</TableHead>
                  <TableHead className="text-right text-slate-600 font-black">الهوية السيادية</TableHead>
                  <TableHead className="text-center text-slate-600 font-black">مصفوفة الصلاحيات</TableHead>
                  <TableHead className="text-center text-slate-600 font-black">النبض المالي</TableHead>
                  <TableHead className="text-center text-slate-600 font-black">الحالة</TableHead>
                  <TableHead className="text-center text-slate-600 font-black">إجراء</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStaff.map((staff) => (
                  <TableRow key={staff.id} className="hover:bg-slate-50 transition-colors group border-slate-100">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center border border-primary/20">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-black text-sm text-slate-900">{staff.fullName}</p>
                          <Badge variant="outline" className="text-[8px] h-4 uppercase font-mono tracking-widest text-slate-500 border-slate-200">{staff.role}</Badge>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5 text-xs font-mono text-primary font-black">
                          <Mail className="h-3 w-3" /> {staff.email}
                        </div>
                        <p className="text-[10px] text-slate-500 flex items-center gap-1">
                          <Fingerprint className="h-3 w-3" /> 
                          {canSeeSensitiveData ? staff.nationalId : `******${staff.nationalId.slice(-4)}`}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center gap-1 flex-wrap max-w-[200px] mx-auto">
                        {PERMISSION_MATRIX.map((p) => staff.permissions[p.id as keyof typeof staff.permissions] && (
                          <div key={p.id} title={p.label} className="p-1 bg-slate-100 text-primary rounded-md border border-slate-200">
                            <p.icon className="h-3 w-3" />
                          </div>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                        <div className="flex flex-col items-center gap-1">
                            <div className="flex items-center gap-1 text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                                <CreditCard className="h-3 w-3" />
                                {staff.paymentSystem === 'monthly' ? `${staff.baseSalary} JOD` : `${staff.hourlyRate} / ساعة`}
                            </div>
                            <span className="text-[8px] text-slate-400 uppercase font-bold">{staff.workType}</span>
                        </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex flex-col items-center gap-1">
                        <Badge variant={staff.isActive ? "default" : "destructive"} className="h-5 text-[9px] font-black">
                            {staff.isActive ? "نشط" : "مجمد"}
                        </Badge>
                        <span className="text-[8px] font-mono text-slate-400 opacity-70">
                            {staff.lastActivePulse ? formatDate(staff.lastActivePulse, 'dd/MM HH:mm', locale) : '--:--'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center gap-1">
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          className="text-primary hover:bg-primary/10 h-8 w-8"
                          onClick={() => router.push(`/admin/staff/${staff.id}`)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          className={staff.isActive ? "text-destructive hover:bg-destructive/10 h-8 w-8" : "text-green-600 hover:bg-green-50 h-8 w-8"}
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
      </div>
      
      <div className="p-4 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 flex items-center gap-4">
          <Zap className="h-6 w-6 text-primary/40" />
          <p className="text-[10px] text-slate-500 leading-relaxed font-medium">
            <strong>قانون الدمج القضائي [SC-806]:</strong> تم دمج سجل الكوادر داخل ديوان السجل القانوني لضمان وحدة الهوية والأثر. كافة الأفعال والأسماء الآن في محرك واحد مريح بصرياً.
          </p>
      </div>
    </div>
  );
}
