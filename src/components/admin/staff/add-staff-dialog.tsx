'use client';

import { useState, useEffect } from 'react';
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
import { ShieldCheck, Activity, RefreshCcw, Copy, UserPlus, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { generateSovereignEmail, generateTemporaryPIN } from '@/lib/sovereign-id';
import { useFirestore, useUser } from '@/firebase';
import { StaffService } from '@/services/staff-service';
import { getApp, initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';

/**
 * @component AddStaffDialog
 * @description THE ARTERIAL RECRUITER (SC-560-PHASE-4-SYNC)
 * Protocol 14: Surgical injection of Auth creation to bridge Registry and Identity.
 */
export function AddStaffDialog({ onSuccess }: { onSuccess?: () => void }) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();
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

  const fullName = form.watch('fullName');

  useEffect(() => {
    if (fullName && fullName.length > 5) {
      if (!form.getValues('email')) {
        form.setValue('email', generateSovereignEmail(fullName));
      }
      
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

  const onSubmit = async (data: Partial<Staff>) => {
    if (!user?.email || !firestore) return;

    setIsSubmitting(true);
    let secondaryApp: any = null;

    try {
      // 1. إنشاء حساب Auth مؤقت للموظف (Secondary App Trick)
      const app = getApp();
      secondaryApp = initializeApp(app.options, "RecruitmentApp");
      const secondaryAuth = getAuth(secondaryApp);
      
      const userCredential = await createUserWithEmailAndPassword(
        secondaryAuth, 
        data.email!, 
        data.tempPassword!
      );
      
      const authUid = userCredential.user.uid;

      // 2. الربط المتبادل: حفظ في السجل المدني وسجل المستخدمين
      await StaffService.recruitStaff(firestore, data as any, user.email, authUid);
      
      // 3. تسجيل الخروج من التطبيق الثانوي
      await signOut(secondaryAuth);

      toast({ 
        title: "تم التجنيد بنجاح ✅", 
        description: `تم إنشاء حساب الموظف ${data.fullName} وتوثيقه سحابياً.` 
      });
      
      setOpen(false);
      form.reset();
      setTempPin('');
      
      if (onSuccess) onSuccess();
      
    } catch (error: any) {
      console.error("Recruitment Rupture:", error);
      let msg = "حدث خلل في الاتصال السحابي.";
      if (error.code === 'auth/email-already-in-use') msg = "هذا البريد تم توليده مسبقاً لموظف آخر.";
      toast({ variant: "destructive", title: "فشل التعيين", description: msg });
    } finally {
      if (secondaryApp) await deleteApp(secondaryApp);
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 font-bold">
          <UserPlus className="h-4 w-4" /> إضافة موظف جديد
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader className="text-right">
          <DialogTitle className="flex items-center gap-2 text-xl font-black text-primary">
            <ShieldCheck className="h-6 w-6" /> تجنيد كادر جديد
          </DialogTitle>
          <DialogDescription className="text-xs">
            إدخال القيد المدني وتوليد الهوية الرقمية السيادية لفتح بوابات القلعة.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-b border-dashed pb-6">
              <FormField control={form.control} name="fullName" render={({ field }) => (
                <FormItem>
                  <FormLabel>الاسم الرباعي الكامل</FormLabel>
                  <FormControl><Input placeholder="الاسم كما في الهوية" {...field} disabled={isSubmitting} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="nationalId" render={({ field }) => (
                <FormItem>
                  <FormLabel>الرقم الوطني</FormLabel>
                  <FormControl><Input placeholder="10 خانات رقمية" {...field} maxLength={10} disabled={isSubmitting} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              
              <div className="col-span-1 md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 bg-muted/20 p-4 rounded-lg border border-dashed border-primary/30">
                <div className="space-y-2">
                  <FormLabel className="text-primary font-bold">📧 البريد السيادي (تلقائي)</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input 
                        value={form.watch('email')} 
                        readOnly 
                        className="bg-muted font-mono text-sm border-primary/20" 
                        dir="ltr"
                      />
                    </FormControl>
                    <Button 
                      type="button" 
                      size="icon" 
                      variant="outline" 
                      title="إعادة توليد" 
                      onClick={() => form.setValue('email', generateSovereignEmail(fullName))}
                      disabled={!fullName || isSubmitting}
                    >
                      <RefreshCcw className="h-4 w-4" />
                    </Button>
                  </div>
                  <FormDescription className="text-[10px]">سيتم إنشاء حساب دخول بهذا البريد.</FormDescription>
                </div>

                <div className="space-y-2">
                  <FormLabel className="text-destructive font-bold">🔑 كلمة المرور المؤقتة (PIN)</FormLabel>
                  <div className="flex gap-2">
                    <div className="flex-1 bg-destructive/5 border border-destructive/20 rounded-md px-3 py-2 font-mono font-black text-center tracking-widest text-lg text-destructive">
                      {tempPin || '--------'}
                    </div>
                    <Button 
                      type="button" 
                      size="icon" 
                      variant="ghost" 
                      title="نسخ" 
                      onClick={() => { navigator.clipboard.writeText(tempPin); toast({ title: "تم نسخ الرمز" }); }}
                      disabled={!tempPin || isSubmitting}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <FormDescription className="text-[10px]">سلّم هذا الرمز للموظف يداً بيد.</FormDescription>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-bold text-sm text-muted-foreground flex items-center gap-2">
                <Activity className="h-4 w-4" /> مصفوفة الصلاحيات ورتبة العبور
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
                          <Checkbox 
                            checked={field.value} 
                            onCheckedChange={field.onChange} 
                            disabled={isSubmitting}
                          />
                        </FormControl>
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

            <DialogFooter className="pt-4">
              <Button type="submit" className="w-full font-bold text-lg h-12" disabled={!form.watch('email') || isSubmitting}>
                {isSubmitting ? <Loader2 className="ml-2 h-5 w-5 animate-spin" /> : <ShieldCheck className="ml-2 h-5 w-5" />}
                {isSubmitting ? "جاري إنشاء الهوية وتوثيق القيد..." : "اعتماد القيد وفتح بوابات الدخول"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
