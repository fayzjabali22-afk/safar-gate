'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ShieldAlert, FileText } from 'lucide-react';
import { AddStaffDialog } from '@/components/admin/staff/add-staff-dialog';

/**
 * @page StaffRegistry
 * @description THE REINFORCED CIVIL RECORD (SC-560-PHASE-2)
 * Integrated the AddStaffDialog with Radar Vision matrix.
 * Protocol 88: Prepared for single-pulse data loading.
 */
export default function StaffPage() {
  // Reserved for Phase 3: Firestore Collection Hook
  const [staffList] = useState([]); 

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">سجل الكوادر البشرية</h1>
          <p className="text-muted-foreground">القيد المدني والوظيفي لموظفي القلعة (HR Control).</p>
        </div>
        {/* SC-560: Injected the Radar Vision Dialog */}
        <AddStaffDialog />
      </div>

      <Card className="border-0 shadow-md">
        <CardHeader className="bg-muted/30 border-b">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-primary" />
            <div>
                <CardTitle className="text-lg">القيد المدني النشط</CardTitle>
                <CardDescription>قائمة الموظفين المعتمدين في النظام السيادي بمفاتيحهم الرادارية.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="flex flex-col items-center justify-center py-24 text-center space-y-4">
            <div className="bg-muted p-6 rounded-full">
                <FileText className="h-12 w-12 text-muted-foreground opacity-20" />
            </div>
            <div className="space-y-1">
                <h3 className="text-lg font-bold">السجل قيد التحديث</h3>
                <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                    بانتظار المرحلة الثالثة لربط قاعدة البيانات وعرض مصفوفة صلاحيات كل موظف.
                </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
