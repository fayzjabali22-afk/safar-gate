'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmail } from '@/lib/simple-auth';
import { useToast } from '@/hooks/use-toast';
import { Shield, ArrowRight, Loader2 } from 'lucide-react';
import { useLocale } from 'next-intl';

/**
 * @page AdminLoginPage
 * @description THE REINFORCED ADMIN PORTAL (GOLD STANDARD - SC-555-FINAL)
 * Protocol 30: Sovereign Welding - Hardened Token Refresh and Location Sync.
 * This file is designated as the definitive reference for Admin Authentication.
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

  const form = useForm<AdminLoginFormValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: 'owner@safar.com', password: 'Safar2026' },
  });

  const onSubmit = async (data: AdminLoginFormValues) => {
    if (!auth || !firestore) return;
    
    try {
        const result = await signInWithEmail(auth, firestore, data.email, data.password);
        if (result?.user) {
            /**
             * 🏛️ SOVEREIGN WELDING PROTOCOL [SC-555]:
             * 1. FORCE TOKEN REFRESH: We manually trigger getIdToken(true) to force Firebase 
             * to pull the latest Custom Claims (role: owner/admin) from the backend. 
             * This prevents the "Unstamped Passport" error where the JWT lacks roles.
             */
            await result.user.getIdToken(true);
            
            toast({ title: 'تم التحقق من الختم السيادي ✅' });
            
            /**
             * 2. ARTERIAL RELOAD (window.location.href):
             * Unlike router.push (Soft Navigation), window.location.href triggers a full network request.
             * CRITICAL REASON: This ensures that the newly set Cookie (__session) is included in the 
             * very next request headers sent to the Middleware (src/middleware.ts). 
             * Soft navigation often fails to sync the cookie jar in time, causing 403 redirect loops.
             */
            window.location.href = `/${locale}/admin`;
        } else {
            toast({ variant: 'destructive', title: 'فشل الدخول', description: 'البيانات غير صحيحة.' });
        }
    } catch (err: any) {
        // Protocol 20: No silent errors.
        console.error("[Sovereign Auth] Citadel login rupture:", err.message);
        toast({ variant: 'destructive', title: 'خطأ تقني', description: err.message });
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
        <Card className="w-full max-w-md border-2 border-primary/50 shadow-2xl">
          <CardHeader className="text-center space-y-2">
            <Shield className="h-12 w-12 text-primary mx-auto"/>
            <CardTitle className="text-3xl font-bold">بوابة القلعة</CardTitle>
            <p className="text-muted-foreground text-sm">تسجيل دخول القيادة العليا</p>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel>البريد الإلكتروني</FormLabel>
                    <FormControl><Input type="email" placeholder="admin@safar.com" {...field} dir="ltr" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}/>
                <FormField control={form.control} name="password" render={({ field }) => (
                  <FormItem>
                    <FormLabel>كلمة المرور</FormLabel>
                    <FormControl><Input type="password" {...field} dir="ltr" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}/>
                <Button type="submit" className="w-full h-12 text-lg font-bold" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? <Loader2 className="animate-spin" /> : "دخول إلى غرفة القيادة"}
                </Button>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="justify-center border-t p-4">
            <Button variant="ghost" size="sm" onClick={() => window.location.href = '/'} className="text-muted-foreground">
              <ArrowRight className="ml-2 h-4 w-4" /> {locale === 'ar' ? 'العودة للرئيسية' : 'Back to Home'}
            </Button>
          </CardFooter>
        </Card>
    </div>
  );
}
