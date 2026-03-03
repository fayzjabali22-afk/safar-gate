'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { StaffSchema, type Staff } from '@/types/staff';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Shield, ShieldCheck, Banknote, MessageSquare, Activity, Lock, Share2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

/**
 * @component AddStaffDialog
 * @description THE RECRUITMENT ROOM (SC-560-PHASE-2)
 * Combines civil data entry with the Radar Authority Matrix.
 */

const PERMISSION_MATRIX = [
  { id: 'fieldControl', label: 'إدارة الميدان', desc: 'تجميد/تفعيل (ناقل/مسافر)', icon: Shield },
  { id: 'sovereignComm', label: 'التواصل السيادي', desc: 'إرسال إشعارات رسمية', icon: MessageSquare },
  { id: 'liveMonitoring', label: 'محرك النبض', desc: 'مراقبة الدردشات الحية', icon: Activity },
  { id: 'socialMedia', label: 'الإعلام الرقمي', desc: 'الرد على السوشيال ميديا', icon: Share2 },
  { id: 'treasury', label: 'الخزينة', desc: 'اعتماد شحن الأرصدة', icon: Banknote },
  { id: 'securityAdmin', label: 'إدارة الهوية', desc: 'تصفير كلمات المرور', icon: Lock },
] as const;

export function AddStaffDialog() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  
  const form = useForm<Partial<Staff>>({
    resolver: zodResolver(StaffSchema),
    defaultValues: {
      fullName: '',
      nationalId: '',
      email: '',
      phoneNumber: '',
      permissions: {
        fieldControl: false,
        sovereignComm: false,
        liveMonitoring: false,
        socialMedia: false,
        treasury: false,
        securityAdmin: false,
      }
    }
  });

  const onSubmit = async (data: Partial<Staff>) => {
    // Phase 3: Cloud Binding
    console.log("Sovereign Staff Data Captured:", data);
    toast({ 
      title: "تم تسجيل القيد المبدئي", 
      description: "تم استيعاب البيانات برمجياً، بانتظار الربط السحابي في المرحلة القادمة." 
    });
    setOpen(false);
    form.reset();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 font-bold bg-primary text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" /> إضافة موظف جديد
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader className="text-right">
          <DialogTitle className="flex items-center gap-2 text-xl font-black text-primary">
            <ShieldCheck className="h-6 w-6" /> تجنيد كادر جديد
          </DialogTitle>
          <DialogDescription>
            أدخل القيد المدني وخصص مفاتيح السلطة (الرؤية الرادارية).
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            
            {/* 1. القيد المدني */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-b border-dashed pb-6">
              <FormField control={form.control} name="fullName" render={({ field }) => (
                <FormItem>
                  <FormLabel>الاسم الرباعي الكامل</FormLabel>
                  <FormControl><Input placeholder="الاسم كما في الهوية" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="nationalId" render={({ field }) => (
                <FormItem>
                  <FormLabel>الرقم الوطني</FormLabel>
                  <FormControl><Input placeholder="10 خانات رقمية" {...field} maxLength={10} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="email" render={({ field }) => (
                <FormItem>
                  <FormLabel>البريد الإلكتروني الرسمي</FormLabel>
                  <FormControl><Input type="email" placeholder="name@safar-gate.com" {...field} dir="ltr" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="phoneNumber" render={({ field }) => (
                <FormItem>
                  <FormLabel>رقم الهاتف (اختياري)</FormLabel>
                  <FormControl><Input placeholder="079..." {...field} dir="ltr" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            {/* 2. مصفوفة الصلاحيات (Radar Matrix) */}
            <div className="space-y-4">
              <h3 className="font-bold text-sm text-muted-foreground flex items-center gap-2">
                <Activity className="h-4 w-4" /> مصفوفة الصلاحيات (Authority Matrix)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {PERMISSION_MATRIX.map((perm) => (
                  <FormField
                    key={perm.id}
                    control={form.control}
                    name={`permissions.${perm.id}` as any}
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-x-reverse space-y-0 rounded-md border p-4 shadow-sm hover:bg-muted/50 transition-colors">
                        <FormControl>
                          <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                        <div className="space-y-1 leading-none mr-2">
                          <FormLabel className="font-bold flex items-center gap-2 cursor-pointer">
                            <perm.icon className="h-4 w-4 text-primary" /> {perm.label}
                          </FormLabel>
                          <FormDescription className="text-[10px]">{perm.desc}</FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />
                ))}
              </div>
            </div>

            <DialogFooter className="pt-4">
              <Button type="submit" className="w-full font-bold text-lg h-12">
                <ShieldCheck className="ml-2 h-5 w-5" /> اعتماد القيد وتجنيد الموظف
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
