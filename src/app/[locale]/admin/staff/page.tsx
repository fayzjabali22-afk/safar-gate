'use client';

import { useState, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  ShieldCheck, User, Loader2, RefreshCw, Eye, 
  Search, Filter, Fingerprint, Mail, Ban, CheckCircle2,
  Zap, CreditCard, Activity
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
import { useRouter } from 'next/navigation';
import { formatDate } from '@/lib/formatters';
import { Input } from '@/components/ui/input';
import { useUserProfile } from '@/hooks/use-user-profile';
import { cn } from '@/lib/utils';

/**
 * @page StaffRegistry (The Golden Record)
 * @description THE UNIFIED SOVEREIGN HUB (DIAMOND STERILIZED - SC-806 V3.2)
 * [SC-806 V3.2]: Consolidated Identity Genome. Eradicated Ghost Twins.
 * Protocol 16: Sterilized. Protocol 88: Zero-Chatter Pulse.
 * Protocol 43: Autonomous Island.
 */
export default function StaffPage() {
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  const locale = useLocale();
  const { profile: adminProfile, checkPermission } = useUserProfile();
  const tError = useTranslations('errorDictionary');
  const tCommon = useTranslations('common');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);

  // [PROTOCOL 88]: Zero-Chatter Pulse (Memoized Query)
  const staffQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return StaffService.getRegistryQuery(firestore);
  }, [firestore]);

  const { data: staffList, isLoading } = useCollection<Staff>(staffQuery);

  // [PROTOCOL 16]: Memoized O(n) Refinement (Data Hygiene)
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

  // [PROTOCOL 16]: Memoized Sovereign Handler (Loose Coupling)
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
    <div className="space-y-6 animate-in fade-in duration-700 p-2 md:p-4" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
            <ShieldCheck className="h-8 w-8 text-primary animate-pulse" />
            السجل المدني والوظيفي الموحد
          </h1>
          <p className="text-muted-foreground text-sm mt-1 font-bold">
            القيد الذهبي لكافة حاملي مفاتيح القلعة [The Golden Record].
          </p>
        </div>
        <div className="flex gap-2">
            <AddStaffDialog />
        </div>
      </div>

      <Card className="border-primary/10 bg-primary/5 shadow-sm">
          <CardContent className="p-4 flex items-center gap-4">
              <div className="flex items-center gap-2 text-primary font-black px-2 border-l border-primary/20 shrink-0">
                  <Filter className="h-5 w-5" /> الرادار
              </div>
              <div className="flex-1 relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="ابحث بالاسم، البريد السيادي، أو الرقم الوطني..." 
                    className="pr-10 h-12 bg-background border-primary/10 shadow-inner font-bold"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
              </div>
          </CardContent>
      </Card>

      <Card className="border-0 shadow-2xl overflow-hidden bg-card/50 backdrop-blur-md">
        <CardHeader className="bg-muted/30 border-b">
          <CardTitle className="text-lg font-black flex items-center gap-2">
            <Fingerprint className="h-5 w-5 text-primary" />
            بيانات الهوية والنبض الوظيفي
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-32 gap-4">
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
              <p className="font-bold text-muted-foreground animate-pulse">جاري جلب القيد الذهبي...</p>
            </div>
          ) : filteredStaff.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <User className="h-12 w-12 text-muted-foreground opacity-20 mb-4" />
              <h3 className="text-lg font-bold">السجل خالي حالياً</h3>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/10">
                <TableRow>
                  <TableHead className="text-right py-4">الموظف والرتبة</TableHead>
                  <TableHead className="text-right">الهوية السيادية</TableHead>
                  <TableHead className="text-center">مصفوفة الصلاحيات</TableHead>
                  <TableHead className="text-center">النبض المالي</TableHead>
                  <TableHead className="text-center">الحالة</TableHead>
                  <TableHead className="text-center">إجراء</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStaff.map((staff) => (
                  <TableRow key={staff.id} className="hover:bg-primary/5 transition-colors group">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center border border-primary/20">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-black text-sm">{staff.fullName}</p>
                          <Badge variant="outline" className="text-[8px] h-4 uppercase font-mono tracking-widest">{staff.role}</Badge>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5 text-xs font-mono text-primary font-black">
                          <Mail className="h-3 w-3" /> {staff.email}
                        </div>
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <Fingerprint className="h-3 w-3" /> 
                          {canSeeSensitiveData ? staff.nationalId : `******${staff.nationalId.slice(-4)}`}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center gap-1 flex-wrap max-w-[200px] mx-auto">
                        {PERMISSION_MATRIX.map((p) => staff.permissions[p.id as keyof typeof staff.permissions] && (
                          <div key={p.id} title={p.label} className="p-1 bg-primary/10 text-primary rounded-md border border-primary/20">
                            <p.icon className="h-3 w-3" />
                          </div>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                        <div className="flex flex-col items-center gap-1">
                            <div className="flex items-center gap-1 text-[10px] font-black text-green-600 bg-green-50 px-2 py-0.5 rounded-full border border-green-100">
                                <CreditCard className="h-3 w-3" />
                                {staff.paymentSystem === 'monthly' ? `${staff.baseSalary} JOD` : `${staff.hourlyRate} / ساعة`}
                            </div>
                            <span className="text-[8px] text-muted-foreground uppercase font-bold">{staff.workType}</span>
                        </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex flex-col items-center gap-1">
                        <Badge variant={staff.isActive ? "default" : "destructive"} className="h-5 text-[9px] font-black">
                            {staff.isActive ? "نشط" : "مجمد"}
                        </Badge>
                        <span className="text-[8px] font-mono text-muted-foreground opacity-50">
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
        </CardContent>
      </Card>
      
      <div className="p-4 bg-muted/20 rounded-2xl border-2 border-dashed border-primary/10 flex items-center gap-4">
          <Zap className="h-6 w-6 text-primary/40" />
          <p className="text-[10px] text-muted-foreground leading-relaxed font-medium">
            <strong>ميثاق السجل الذهبي [SC-806]:</strong> كافة التعديلات على هذا السجل موثقة جنائياً في سجل الرقابة للأبد. يُمنع حذف أي كادر، التجميد هو وسيلة الإبعاد الرسمية فقط لضمان تتبع الأثر المالي.
          </p>
      </div>
    </div>
  );
}
