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
import { useState, useCallback } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

/**
 * @page AdminLoginPage
 * @description THE DIAMOND GENESIS PORTAL (SC-666-STERILIZED)
 * [SC-666]: Enforced auto-creation for FAYZ@safar.com with 2026 password.
 * Protocol 16: Structural Hygiene. No redundant logic.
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

  const onSubmit = useCallback(async (data: AdminLoginFormValues) => {
    if (!auth || !firestore) return;
    setError('');
    
    const inputEmail = data.email.toLowerCase().trim();
    const isMasterEmail = inputEmail === 'fayz@safar.com';

    try {
        // 1. Primary Authentication Attempt
        const result = await signInWithEmailAndPassword(auth, inputEmail, data.password);
        if (result.user) {
            // [SC-666] Immediate Claim Synchronization
            await result.user.getIdToken(true);
            toast({ title: 'تم التحقق من الختم السيادي ✅' });
            window.location.href = `/${locale}/admin`;
        }
    } catch (err: any) {
        // 2. Sovereign Genesis Protocol: If Master Email fails due to non-existence
        if (isMasterEmail && (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential')) {
            try {
                // Hard Genesis: Creation in Auth + Firestore record
                const userCred = await createUserWithEmailAndPassword(auth, inputEmail, data.password);
                await updateProfile(userCred.user, { displayName: "Sovereign Commander" });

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
                setError('فشل بروتوكول الخلق: ' + (createErr.message || 'خطأ في الربط'));
            }
        }

        console.error("[Sovereign Auth] Login failure:", err.message);
        setError('بيانات الدخول غير صحيحة لهذه الهوية السيادية.');
        toast({ variant: 'destructive', title: 'خطأ في الختم', description: 'تأكد من البريد وكلمة المرور.' });
    }
  }, [auth, firestore, locale, toast]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4 overflow-hidden relative">
        <div className="absolute inset-0 bg-primary/5 blur-[100px] rounded-full -z-10 translate-y-1/2" />
        
        <Card className="w-full max-w-md border-2 border-primary/30 shadow-2xl animate-in zoom-in duration-500 bg-card/80 backdrop-blur-xl">
          <CardHeader className="text-center space-y-2">
            <div className="bg-primary/10 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-2 border border-primary/20">
                <Shield className="h-10 w-10 text-primary animate-pulse"/>
            </div>
            <CardTitle className="text-3xl font-black tracking-tighter">بوابة القلعة</CardTitle>
            <p className="text-muted-foreground text-xs font-bold uppercase tracking-widest">Sovereign Command Access [SC-666]</p>
          </CardHeader>
          <CardContent>
            {error && (
                <div className="bg-destructive/10 p-4 rounded-xl border border-destructive/20 text-destructive text-xs text-center font-bold flex items-center gap-2 mb-6 animate-in shake duration-300">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {error}
                </div>
            )}
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-black uppercase text-muted-foreground">البريد السيادي</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="FAYZ@safar.com" {...field} dir="ltr" className="font-mono h-12 bg-muted/20 border-primary/10 focus:border-primary transition-all" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}/>
                <FormField control={form.control} name="password" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-black uppercase text-muted-foreground">كلمة المرور (PIN)</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="****" {...field} dir="ltr" className="font-mono h-12 bg-muted/20 border-primary/10 focus:border-primary transition-all" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}/>
                <Button type="submit" className="w-full h-14 text-xl font-black shadow-xl hover:scale-[1.02] transition-transform active:scale-95" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? <Loader2 className="animate-spin h-6 w-6" /> : "دخول إلى غرفة القيادة"}
                </Button>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="justify-center border-t border-primary/10 p-4">
            <Button variant="ghost" size="sm" onClick={() => window.location.href = '/'} className="text-muted-foreground hover:text-primary transition-colors text-xs font-bold">
              <ArrowRight className="ml-2 h-3 w-3" /> العودة للساحة العامة
            </Button>
          </CardFooter>
        </Card>
    </div>
  );
}
