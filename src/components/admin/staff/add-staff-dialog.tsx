'use client';

import { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { StaffSchema, type Staff, PERMISSION_MATRIX } from '@/types/staff';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ShieldCheck, Activity, RefreshCcw, Copy, UserPlus, Loader2, Briefcase, DollarSign } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { generateSovereignEmail, generateTemporaryPIN } from '@/lib/sovereign-id';
import { useFunctions } from '@/firebase';
import { httpsCallable } from 'firebase/functions';

/**
 * @component AddStaffDialog
 * @description THE REINFORCED RECRUITER (HR EXPANSION - SC-643)
 * Protocol 14 & 16: CSS Frozen, Smart Financial Inputs injected without bloat.
 */
export function AddStaffDialog({ onSuccess }: { onSuccess?: () => void }) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const functions = useFunctions();
  const [tempPin, setTempPin] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const form = useForm<Partial<Staff>>({
    resolver: zodResolver(StaffSchema),
    defaultValues: {
      fullName: '',
      nationalId: '',
      email: '',
      phoneNumber: '',
      role: 'support',
      workType: 'office',
      paymentSystem: 'monthly',
      baseSalary: 0,
      hourlyRate: 0,
      currency: 'JOD',
      permissions: {
        fieldControl: false, sovereignComm: false, liveMonitoring: false,
        socialMedia: false, treasury: false, securityAdmin: false, financeVault: false,
      }
    }
  });

  const fullName = form.watch('fullName');
  const paymentSystem = form.watch('paymentSystem');

  useEffect(() => {
    if (fullName && fullName.length > 5) {
      if (!form.getValues('email')) form.setValue('email', generateSovereignEmail(fullName));
      if (!tempPin) {
        const pin = generateTemporaryPIN();
        setTempPin(pin);
        form.setValue('tempPassword', pin);
      }
    } else if (!fullName) {
      form.setValue('email', '');
      setTempPin('');
    }
  }, [fullName, form, tempPin]);

  const onSubmit = useCallback(async (data: Partial<Staff>) => {
    if (!functions) return;
    setIsSubmitting(true);
    try {
      const recruitFn = httpsCallable(functions, 'recruitSovereignStaff');
      await recruitFn(data);
      
      toast({ title: "تم التجنيد بنجاح ✅", description: `تم إنشاء الهوية السحابية والملف المهني لـ ${data.fullName}.` });
      setOpen(false);
      form.reset();
      setTempPin('');
      if (onSuccess) onSuccess();
    } catch (error: any) {
      toast({ variant: "destructive", title: "فشل التجنيد", description: error.message || "حدث خلل في النواة السحابية." });
    } finally {
      setIsSubmitting(false);
    }
  }, [functions, form, onSuccess, toast]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 font-bold"><UserPlus className="h-4 w-4" /> إضافة كادر جديد</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[750px] max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader className="text-right">
          <DialogTitle className="flex items-center gap-2 text-xl font-black text-primary">
            <ShieldCheck className="h-6 w-6" /> التجنيد والهيكل الإداري
          </DialogTitle>
          <DialogDescription className="text-xs">
            إدخال القيد المدني، تحديد الرتبة، وتأسيس الملف المالي للموظف في النواة السحابية.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Section 1: Identity */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-b border-dashed pb-4">
              <FormField control={form.control} name="fullName" render={({ field }) => (
                <FormItem><FormLabel>الاسم الرباعي</FormLabel><FormControl><Input placeholder="الاسم كما في الهوية" {...field} disabled={isSubmitting} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="nationalId" render={({ field }) => (
                <FormItem><FormLabel>الرقم الوطني</FormLabel><FormControl><Input placeholder="10 خانات رقمية" {...field} maxLength={10} disabled={isSubmitting} /></FormControl><FormMessage /></FormItem>
              )} />
            </div>

            {/* Section 2: Sovereign Profile & Finance [SC-643] */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-b border-dashed pb-4 bg-muted/10 p-3 rounded-lg">
              <FormField control={form.control} name="role" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-primary font-bold flex items-center gap-1"><ShieldCheck className="h-3 w-3"/> الرتبة السيادية</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isSubmitting}>
                    <FormControl><SelectTrigger><SelectValue placeholder="اختر الرتبة" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="admin">مدير نظام (Admin)</SelectItem>
                      <SelectItem value="operations_manager">مدير عمليات (Operations)</SelectItem>
                      <SelectItem value="developer">مبرمج/تقني (Developer)</SelectItem>
                      <SelectItem value="moderator">مشرف (Moderator)</SelectItem>
                      <SelectItem value="support">دعم فني (Support)</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              
              <FormField control={form.control} name="workType" render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-1"><Briefcase className="h-3 w-3"/> طبيعة العمل</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isSubmitting}>
                    <FormControl><SelectTrigger><SelectValue placeholder="اختر طبيعة العمل" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="office">مكتبي (On-site)</SelectItem>
                      <SelectItem value="remote">عن بعد (Remote)</SelectItem>
                      <SelectItem value="hybrid">هجين (Hybrid)</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="paymentSystem" render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-1"><DollarSign className="h-3 w-3"/> نظام الأجور</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isSubmitting}>
                    <FormControl><SelectTrigger><SelectValue placeholder="نظام الدفع" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="monthly">راتب شهري مقطوع</SelectItem>
                      <SelectItem value="hourly">نظام المياومة (ساعة)</SelectItem>
                      <SelectItem value="commission">عمولة فقط</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />

              {/* Smart Financial Inputs */}
              {paymentSystem === 'monthly' && (
                <FormField control={form.control} name="baseSalary" render={({ field }) => (
                  <FormItem className="col-span-1 md:col-span-3 animate-in fade-in">
                    <FormLabel>الراتب الأساسي (JOD)</FormLabel>
                    <FormControl><Input type="number" {...field} disabled={isSubmitting} className="font-mono font-bold text-lg" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              )}
              {paymentSystem === 'hourly' && (
                <FormField control={form.control} name="hourlyRate" render={({ field }) => (
                  <FormItem className="col-span-1 md:col-span-3 animate-in fade-in">
                    <FormLabel>أجر الساعة الواحدة (JOD)</FormLabel>
                    <FormControl><Input type="number" {...field} disabled={isSubmitting} className="font-mono font-bold text-lg" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              )}
            </div>

            {/* Section 3: Generated Credentials */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-primary/5 p-4 rounded-lg border border-primary/20">
                <div className="space-y-2">
                  <FormLabel className="text-primary font-bold">📧 البريد السيادي</FormLabel>
                  <FormControl><Input value={form.watch('email')} readOnly className="bg-background font-mono text-sm" dir="ltr" /></FormControl>
                </div>
                <div className="space-y-2">
                  <FormLabel className="text-destructive font-bold">🔑 الرمز المؤقت (PIN)</FormLabel>
                  <div className="flex gap-2">
                    <div className="flex-1 bg-background border rounded-md px-3 py-2 font-mono font-black text-center tracking-widest text-lg text-destructive">
                      {tempPin || '----'}
                    </div>
                  </div>
                </div>
            </div>

            {/* Section 4: Permissions */}
            <div className="space-y-4">
              <h3 className="font-bold text-sm text-muted-foreground flex items-center gap-2">
                <Activity className="h-4 w-4" /> مصفوفة الصلاحيات التفصيلية
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {PERMISSION_MATRIX.map((perm) => (
                  <FormField
                    key={perm.id}
                    control={form.control}
                    name={`permissions.${perm.id}` as any}
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-x-reverse space-y-0 rounded-md border p-3 shadow-sm hover:bg-muted/50 transition-colors">
                        <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} disabled={isSubmitting} /></FormControl>
                        <div className="space-y-1 leading-none mr-2">
                          <FormLabel className="font-bold flex items-center gap-2 cursor-pointer text-xs">
                            <perm.icon className="h-3.5 w-3.5 text-primary" /> {perm.label}
                          </FormLabel>
                          <FormDescription className="text-[10px] leading-tight">{perm.desc}</FormDescription>
                        </div>
                      </FormItem>
                    )}
                  />
                ))}
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button type="submit" className="w-full font-bold text-lg h-12" disabled={!form.watch('email') || isSubmitting}>
                {isSubmitting ? <Loader2 className="ml-2 h-5 w-5 animate-spin" /> : <ShieldCheck className="ml-2 h-5 w-5" />}
                {isSubmitting ? "جاري الصهر السحابي..." : "اعتماد القيد وإنشاء الملف المهني"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
