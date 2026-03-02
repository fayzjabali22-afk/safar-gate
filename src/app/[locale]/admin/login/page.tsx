'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useAuth, useFirestore, errorEmitter, FirestorePermissionError } from '@/firebase';
import { signInWithEmail } from '@/lib/simple-auth';
import { useToast } from '@/hooks/use-toast';
import { Shield, ArrowRight, Loader2 } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { useLocale } from 'next-intl';

const adminLoginSchema = z.object({
  email: z.string().email('البريد الإلكتروني غير صالح.'),
  password: z.string().min(1, 'كلمة المرور مطلوبة.'),
});

type AdminLoginFormValues = z.infer<typeof adminLoginSchema>;

/**
 * @page AdminLoginPage
 * @description THE REINFORCED ADMIN PORTAL (SC-551-FINAL)
 * Enforces Hard Token Sync to ensure custom claims are baked into the cookie.
 */
export default function AdminLoginPage() {
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const locale = useLocale();

  const form = useForm<AdminLoginFormValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      email: 'owner@safar.com',
      password: 'Safar2026',
    },
  });

  const onSubmit = async (data: AdminLoginFormValues) => {
    if (!auth || !firestore) {
        toast({ title: "خطأ", description: "خدمات Firebase غير مهيأة.", variant: "destructive" });
        return;
    };
    
    toast({
      title: 'جاري التحقق من الهوية...',
      description: 'الرجاء الانتظار.',
    });

    try {
        const userCredential = await signInWithEmail(auth, firestore, data.email, data.password);
        
        if (userCredential?.user) {
            // [SC-551] FORCE TOKEN REFRESH: Mandatory wait for custom claims to bake in
            await userCredential.user.getIdToken(true);

            const userRef = doc(firestore, 'users', userCredential.user.uid);
            const userDoc = await getDoc(userRef);

            if (userDoc.exists()) {
                const userData = userDoc.data();
                if (userData.role === 'admin' || userData.role === 'owner') {
                    toast({ title: 'أهلاً بعودتك أيها المدير' });
                    // Hard reload to ensure Middleware picks up the newly synchronized __session cookie
                    window.location.href = `/${locale}/admin`;
                } else {
                    await auth.signOut();
                    window.location.href = `/${locale}/login`; 
                }
            } else {
                toast({ variant: "destructive", title: "فشل الدخول", description: "الملف غير موجود." });
                await auth.signOut();
            }
        }
    } catch (err: any) {
        console.error("[Sovereign Login Error]", err);
        toast({ variant: 'destructive', title: 'فشل الدخول', description: err.message });
        await auth.signOut();
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
        <Card className="w-full max-w-md p-6 space-y-6 rounded-lg shadow-2xl border-2 border-primary/50">
          <div className="space-y-2 text-center">
            <div className="flex justify-center">
                <Shield className="h-12 w-12 text-primary"/>
            </div>
            <h1 className="text-3xl font-bold">بوابة القلعة</h1>
            <p className="text-muted-foreground">
              تسجيل الدخول للمدراء والمشرفين فقط
            </p>
          </div>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>البريد الإلكتروني</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="admin@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>كلمة المرور</FormLabel>
                    <FormControl>
                      <Input type="password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? <Loader2 className="animate-spin" /> : "الدخول إلى لوحة التحكم"}
              </Button>
            </form>
          </Form>
          <CardFooter className="flex flex-col items-center justify-center pt-6 pb-0 gap-2">
            <Button variant="ghost" onClick={() => window.location.href = '/'}>
              <ArrowRight className="ml-2 h-4 w-4" />
              العودة إلى الرئيسية
            </Button>
          </CardFooter>
        </Card>
    </div>
  );
}
