'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Plus, ShieldAlert, FileText } from 'lucide-react';
import { useLocale } from 'next-intl';

/**
 * @page StaffRegistry
 * @description PHASE 1: CIVIL RECORD SKELETON
 * Protocol 88: Prepared for single-pulse data loading.
 * Sterilized: Removed redundant imports and boilerplate clutter.
 */
export default function StaffPage() {
  const locale = useLocale();
  // Reserved for Phase 2: Firestore Collection Hook
  const [staffList] = useState([]); 

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">سجل الكوادر البشرية</h1>
          <p className="text-muted-foreground">القيد المدني والوظيفي لموظفي القلعة.</p>
        </div>
        <Button className="gap-2 font-bold bg-primary text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" /> إضافة موظف جديد
        </Button>
      </div>

      <Card className="border-0 shadow-md">
        <CardHeader className="bg-muted/30 border-b">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-primary" />
            <div>
                <CardTitle className="text-lg">القيد المدني النشط</CardTitle>
                <CardDescription>قائمة الموظفين المعتمدين في النظام السيادي.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
            <div className="bg-muted p-6 rounded-full">
                <FileText className="h-12 w-12 text-muted-foreground opacity-20" />
            </div>
            <div className="space-y-1">
                <h3 className="text-lg font-bold">السجل فارغ حالياً</h3>
                <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                    بانتظار المرحلة الثانية لربط قاعدة البيانات وبدء عمليات التجنيد والتعيين.
                </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
