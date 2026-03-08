'use client';

import { useState, useMemo, useCallback } from 'react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { StaffService } from '@/services/staff-service';
import { type Staff, PERMISSION_MATRIX } from '@/types/staff';
import { useUserProfile } from '@/hooks/use-user-profile';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Search, Power, Eye, Loader2, Fingerprint, 
  ShieldAlert
} from 'lucide-react';
import { AddStaffDialog } from '@/components/admin/staff/add-staff-dialog';
import { cn } from '@/lib/utils';

/**
 * @component StaffRegistryHub
 * @description THE REINFORCED SOVEREIGN DNA (DIAMOND STERILIZED - SC-806 V3.4)
 * [SC-806 V3.4]: Fused Logic Hub. Acts as the SSOT for Staff Data display.
 * Protocol 16: Pure presentational island. Protocol 88: Resource Protected.
 */
export default function StaffRegistryHub() {
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const { checkPermission } = useUserProfile();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [isProcessing, setIsProcessing] = useState<string | null>(null);

  // [PROTOCOL 88]: Sovereign Single-Pulse Listener (Memoized Artery)
  const registryQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return StaffService.getRegistryQuery(firestore);
  }, [firestore]);

  const { data: staffList, isLoading } = useCollection<Staff>(registryQuery);

  // [PROTOCOL 16]: Memoized Operational Filter (Zero-Waste Logic)
  const filteredStaff = useMemo(() => {
    if (!staffList) return [];
    const q = searchTerm.toLowerCase().trim();
    if (!q) return staffList;
    return staffList.filter(s => 
      s.fullName?.toLowerCase().includes(q) || 
      s.email?.toLowerCase().includes(q) || 
      s.role?.toLowerCase().includes(q)
    );
  }, [staffList, searchTerm]);

  const handleToggleStatus = useCallback(async (staff: Staff) => {
    if (!firestore) return;
    setIsProcessing(staff.id);
    try {
      await StaffService.toggleStaffStatus(firestore, staff, staff.isActive);
      toast({ title: staff.isActive ? "تم تجميد الكادر ❄️" : "تم إعادة التفعيل ✅" });
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'فشل الإجراء', description: e.message });
    } finally {
      setIsProcessing(null);
    }
  }, [firestore, toast]);

  const canManage = checkPermission('securityAdmin');

  return (
    <div className="space-y-6 animate-in fade-in duration-500 bg-white p-6 rounded-2xl border border-slate-200" dir="rtl">
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex-1 relative w-full max-w-md">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input 
            placeholder="البحث في السجل الذهبي (اسم، بريد، رتبة)..." 
            className="pr-10 h-11 bg-slate-50 border-slate-200 font-bold text-slate-900"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <AddStaffDialog onSuccess={() => {}} />
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-slate-50 border-b border-slate-200">
            <TableRow>
              <TableHead className="py-4 text-right text-slate-600 font-black">الكادر السيادي</TableHead>
              <TableHead className="text-right text-slate-600 font-black">الرتبة والدور</TableHead>
              <TableHead className="text-right text-slate-600 font-black">الرقم الوطني</TableHead>
              <TableHead className="text-right text-slate-600 font-black">الصلاحيات النشطة</TableHead>
              <TableHead className="text-center text-slate-600 font-black">الحالة</TableHead>
              <TableHead className="text-center text-slate-600 font-black w-[120px]">إجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <TableRow key={i}><TableCell colSpan={6}><Skeleton className="h-14 w-full opacity-50" /></TableCell></TableRow>
              ))
            ) : filteredStaff.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-20 opacity-30">
                  <div className="flex flex-col items-center gap-2">
                    <Fingerprint className="h-12 w-12 text-slate-300" />
                    <p className="font-black text-slate-900">لا توجد سجلات مطابقة في ديوان العدالة.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredStaff.map(staff => (
                <TableRow key={staff.id} className={cn(
                  "hover:bg-slate-50/80 transition-colors border-slate-100",
                  !staff.isActive && "opacity-60 grayscale-[0.5] bg-slate-50/30"
                )}>
                  <TableCell>
                    <div className="flex items-center gap-3 text-right">
                      <Avatar className="h-10 w-10 border-2 border-white shadow-sm ring-1 ring-slate-100">
                        <AvatarFallback className="bg-primary/10 text-primary font-black">{staff.fullName?.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col min-w-0">
                        <span className="font-black text-sm text-slate-900 truncate">{staff.fullName}</span>
                        <span className="text-[10px] font-mono text-slate-500 truncate" dir="ltr">{staff.email}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-bold text-[10px] bg-white text-slate-700 uppercase tracking-tighter border-slate-200">
                      {staff.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 font-mono text-[11px] text-slate-600">
                      <Fingerprint className="h-3 w-3 opacity-40" />
                      {canManage ? staff.nationalId : `******${staff.nationalId?.slice(-4)}`}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1 max-w-[200px]">
                      {PERMISSION_MATRIX.map(p => {
                        const hasPerm = (staff.permissions as any)?.[p.id];
                        if (!hasPerm) return null;
                        return (
                          <div key={p.id} title={p.label} className="h-5 w-5 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
                            <p.icon className="h-3 w-3" />
                          </div>
                        );
                      })}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge className={cn(
                      "font-black text-[10px] h-5 px-2",
                      staff.isActive ? "bg-emerald-500 text-white" : "bg-slate-400 text-white"
                    )}>
                      {staff.isActive ? "نشط" : "مجمد"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-center gap-1">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-primary hover:bg-primary/5"
                        onClick={() => router.push(`/admin/staff/${staff.id}`)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className={cn(
                          "h-8 w-8",
                          staff.isActive ? "text-destructive hover:bg-destructive/5" : "text-emerald-600 hover:bg-emerald-50"
                        )}
                        onClick={() => handleToggleStatus(staff)}
                        disabled={isProcessing === staff.id || staff.role === 'owner'}
                      >
                        {isProcessing === staff.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Power className="h-4 w-4" />}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
        <p className="text-[10px] text-slate-500 font-bold leading-relaxed">
          <strong>ميثاق السجل الذهبي [SC-806]:</strong> كافة البيانات هنا مستمدة مباشرة من ديوان العدالة. الحذف غير متاح؛ التجميد هو الإجراء القانوني الوحيد لضمان الحفاظ على الأثر الجنائي للأفعال السابقة للكادر.
        </p>
      </div>

    </div>
  );
}
