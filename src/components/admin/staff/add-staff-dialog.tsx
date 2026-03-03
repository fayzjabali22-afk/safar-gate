'use client';

import { useState, useEffect } from 'react';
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
import { ShieldCheck, MessageSquare, Activity, Lock, Share2, Shield, RefreshCcw, Copy, UserPlus, Loader2, Banknote } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { generateSovereignEmail, generateTemporaryPIN } from '@/lib/sovereign-id';
import { useFirestore, useUser } from '@/firebase';
import { StaffService } from '@/services/staff-service';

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
    try {
      // [SC-560-PHASE-4] CLOUD BINDING: Commit to Firestore
      await StaffService.recruitStaff(firestore, data as any, user.email);
      
      toast({ 
        title: "تم التجنيد بنجاح ✅", 
        description: `تم اعتماد تعيين ${data.fullName} في السجل المدني.` 
      });
      
      setOpen(false);
      form.reset();
      setTempPin('');
      
      // Protocol 30: Hard Refresh to sync the list view
      window.location.reload();
      
    } catch (error: any) {
      console.error("Recruitment Rupture:", error);
      toast({ 
        variant: "destructive",
        title: "فشل التعيين", 
        description: "حدث خلل في الاتصال السحابي بالقلعة." 
      });
    } finally {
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
            أدخل القيد المدني وسيتم توليد الهوية الرقمية السيادية آلياً.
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
                  <FormDescription className="text-[10px]">يستخدم للدخول إلى القلعة فقط.</FormDescription>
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

              <FormField control={form.control} name="phoneNumber" render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>رقم الهاتف (اختياري)</FormLabel>
                  <FormControl><Input placeholder="079..." {...field} dir="ltr" disabled={isSubmitting} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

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
                {isSubmitting ? "جاري اعتماد التعيين..." : "اعتماد القيد وتجنيد الموظف"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
