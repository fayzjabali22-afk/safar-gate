'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useAuth, useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { Shield, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useState } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

/**
 * @page AdminLoginPage
 * @description THE REINFORCED SOVEREIGN PORTAL (DIAMOND IMMUNITY - SC-666)
 * Protocol: Sovereign Auto-Creation and Immediate Identity Welding.
 */

const adminLoginSchema = z.object({
  email: z.string().email('البريد الإلكتروني غير صالح.'),
  password: z.string().min(1, 'كلمة المرور مطلوبة.'),
});

type AdminLoginFormValues = z.infer<typeof adminLoginSchema>;

export default function AdminLoginPage() {
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const locale = useLocale();
  const [error, setError] = useState('');

  const form = useForm<AdminLoginFormValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: 'FAYZ@safar.com', password: '' },
  });

  const onSubmit = async (data: AdminLoginFormValues) => {
    if (!auth || !firestore) return;
    setError('');
    
    const inputEmail = data.email.toLowerCase().trim();
    const isMasterEmail = inputEmail === 'fayz@safar.com';

    try {
        // 1. محاولة تسجيل الدخول
        const result = await signInWithEmailAndPassword(auth, inputEmail, data.password);
        if (result.user) {
            // [SC-666] Force Immediate Identity Welding
            await result.user.getIdToken(true);
            toast({ title: 'تم التحقق من الختم السيادي ✅' });
            window.location.href = `/${locale}/admin`;
        }
    } catch (err: any) {
        // 2. بروتوكول الخلق الماسي: إذا كان القائد والحساب غير موجود
        if (isMasterEmail && (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password')) {
            try {
                // محاولة خلق الحساب في حالة الطوارئ
                const userCred = await createUserWithEmailAndPassword(auth, inputEmail, data.password);
                
                await updateProfile(userCred.user, { displayName: "Sovereign Commander" });

                // تثبيت رتبة المالك في Firestore فوراً
                await setDoc(doc(firestore, 'users', userCred.user.uid), {
                    uid: userCred.user.uid,
                    firstName: 'FAYZ',
                    lastName: 'Safar',
                    email: inputEmail,
                    role: 'owner',
                    isAdmin: true,
                    permissions: { financeVault: true },
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                }, { merge: true });

                await userCred.user.getIdToken(true);
                toast({ title: 'تم خلق الهوية السيادية والعبور بنجاح ✅' });
                window.location.href = `/${locale}/admin`;
                return;
            } catch (createErr: any) {
                // إذا كان الحساب موجوداً والباسورد خطأ، سنعرض رسالة الخطأ الأصلية
                setError('بيانات الدخول غير صحيحة لهذا الحساب السيادي.');
            }
        }

        console.error("[Sovereign Auth] Login failure:", err.message);
        setError('بيانات الدخول غير صحيحة لهذا الحساب السيادي.');
        toast({ variant: 'destructive', title: 'خطأ في الختم', description: 'تأكد من البريد وكلمة المرور.' });
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
        <Card className="w-full max-w-md border-2 border-primary/50 shadow-2xl animate-in zoom-in duration-500">
          <CardHeader className="text-center space-y-2">
            <Shield className="h-12 w-12 text-primary mx-auto"/>
            <CardTitle className="text-3xl font-bold">بوابة القلعة</CardTitle>
            <p className="text-muted-foreground text-sm">تسجيل دخول القيادة العليا [SC-666]</p>
          </CardHeader>
          <CardContent>
            {error && (
                <div className="bg-destructive/10 p-4 rounded-xl border border-destructive/20 text-destructive text-sm text-center font-bold flex items-center gap-2 mb-6 animate-in shake duration-300">
                    <AlertCircle className="h-5 w-5 shrink-0" />
                    {error}
                </div>
            )}
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel>البريد الإلكتروني السيادي</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="FAYZ@safar.com" {...field} dir="ltr" className="font-mono h-12" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}/>
                <FormField control={form.control} name="password" render={({ field }) => (
                  <FormItem>
                    <FormLabel>كلمة المرور (PIN)</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="****" {...field} dir="ltr" className="font-mono h-12" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}/>
                <Button type="submit" className="w-full h-14 text-xl font-black shadow-xl" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? <Loader2 className="animate-spin h-6 w-6" /> : "دخول إلى غرفة القيادة"}
                </Button>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="justify-center border-t p-4">
            <Button variant="ghost" size="sm" onClick={() => window.location.href = '/'} className="text-muted-foreground">
              <ArrowRight className="ml-2 h-4 w-4" /> العودة للرئيسية
            </Button>
          </CardFooter>
        </Card>
    </div>
  );
}
