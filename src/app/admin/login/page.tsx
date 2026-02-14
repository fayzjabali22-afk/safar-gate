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
import { Shield, ArrowRight } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';

const adminLoginSchema = z.object({
  email: z.string().email('البريد الإلكتروني غير صالح.'),
  password: z.string().min(1, 'كلمة المرور مطلوبة.'),
});

type AdminLoginFormValues = z.infer<typeof adminLoginSchema>;

export default function AdminLoginPage() {
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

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

    const userCredential = await signInWithEmail(auth, firestore, data.email, data.password);
    
    if (!userCredential?.user) {
        // signInWithEmail handles its own toasts for primary auth failure.
        return;
    }

    const userRef = doc(firestore, 'users', userCredential.user.uid);
    try {
        const userDoc = await getDoc(userRef);

        if (userDoc.exists()) {
            const userData = userDoc.data();
            if (userData.role === 'admin' || userData.role === 'owner') {
                toast({
                    title: 'أهلاً بعودتك أيها المدير',
                    description: 'سيتم توجيهك إلى لوحة التحكم.',
                });
                router.push('/admin');
            } else {
                // Ghost Protocol: User authenticated but is not an admin.
                // Silently sign out and redirect.
                await signOut(auth);
                router.push('/');
                return;
            }
        } else {
            // This case might happen if user exists in Auth but not in Firestore.
            toast({
                variant: "destructive",
                title: "فشل تسجيل الدخول",
                description: "لم يتم العثور على ملف تعريف المستخدم الموافق.",
            });
             await signOut(auth);
        }
    } catch (err: any) {
        console.error("Login Error:", err);
    
        // [SC-279] Security Sight Logic Injection
        if (err.code === 'permission-denied' || err.message?.includes('permission-denied')) {
            const permissionError = new FirestorePermissionError({
                path: userRef.path,
                operation: 'get',
            });
            errorEmitter.emit('permission-error', permissionError);
    
            toast({
                variant: 'destructive',
                title: 'تم رفض الوصول',
                description: 'حسابك لا يمتلك الصلاحيات السيادية اللازمة لدخول القلعة.',
            });
        } 
        else {
            toast({
                variant: 'destructive',
                title: 'فشل الدخول',
                description: err.message || 'حدث خطأ غير متوقع أثناء تسجيل الدخول.',
            });
        }
    
        await signOut(auth);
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
                      <Input
                        type="email"
                        placeholder="admin@example.com"
                        {...field}
                      />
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
              <Button type="submit" className="w-full">
                الدخول إلى لوحة التحكم
              </Button>
            </form>
          </Form>
          <CardFooter className="flex flex-col items-center justify-center pt-6 pb-0 gap-2">
            <p className="text-xs text-muted-foreground text-center px-4">
                ملاحظة: هذا حساب مالك تجريبي. إذا لم يكن موجوداً، سيتم إنشاؤه تلقائياً.
            </p>
            <Button variant="ghost" onClick={() => router.push('/')}>
              <ArrowRight className="ml-2 h-4 w-4" />
              العودة إلى الرئيسية
            </Button>
          </CardFooter>
        </Card>
    </div>
  );
}
