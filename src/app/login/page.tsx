'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { initiateEmailSignIn } from '@/firebase/non-blocking-login';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useToast } from '@/hooks/use-toast';
import { useUserProfile } from '@/hooks/use-user-profile';
import Link from 'next/link';
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { User, ArrowRight } from 'lucide-react';

const loginSchema = z.object({
  email: z.string().email('البريد الإلكتروني غير صالح.'),
  password: z.string().min(1, 'كلمة المرور مطلوبة.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const bgImage = PlaceHolderImages.find((img) => img.id === 'login-background');
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const { user, profile, isLoading } = useUserProfile();

  useEffect(() => {
    if (!isLoading && user) {
        if (profile?.role === 'carrier') router.replace('/carrier');
        else if (profile?.role === 'admin' || profile?.role === 'owner') router.replace('/admin');
        else router.replace('/dashboard');
    }
  }, [user, profile, isLoading, router]);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    if (!auth) return;
    toast({ title: 'جاري تسجيل الدخول...', description: 'الرجاء الانتظار.' });
    const userCredential = await initiateEmailSignIn(auth, data.email, data.password);
    if (userCredential) {
      // Redirection is handled by the useEffect hook
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center px-4 py-8 md:px-0">
      {bgImage && (
        <Image
          src={bgImage.imageUrl}
          alt={bgImage.description}
          fill
          className="absolute inset-0 -z-10 h-full w-full object-cover"
          data-ai-hint="city night"
        />
      )}
      <div className="absolute inset-0 -z-10 bg-black/60" />
      <div className="absolute top-4 right-4 z-10">
        <Link href="/" className="text-white hover:text-primary transition-colors flex items-center gap-2">
          <ArrowRight className="h-5 w-5" />
          <span>العودة</span>
        </Link>
      </div>
      <Card className="mx-auto max-w-sm bg-card/90 backdrop-blur-sm border-border">
        <CardHeader className="text-center">
          <div className="mx-auto bg-primary/10 p-3 rounded-full w-fit border border-primary">
            <User className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl mt-4">تسجيل دخول المسافرين</CardTitle>
          <CardDescription>
            أهلاً بعودتك. أدخل بياناتك للمتابعة.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem className="grid gap-2">
                    <FormLabel>البريد الإلكتروني</FormLabel>
                    <FormControl><Input type="email" placeholder="m@example.com" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem className="grid gap-2">
                    <FormLabel>كلمة المرور</FormLabel>
                    <FormControl><Input type="password" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button variant="default" type="submit" className="w-full">
                تسجيل الدخول
              </Button>
            </form>
          </Form>
          <div className="mt-4 text-center text-sm">
            لا تملك حساباً؟{' '}
            <Link href="/signup" className="underline">
              أنشئ حساب مسافر من هنا
            </Link>
          </div>
          <div className="mt-4 text-center text-sm">
            هل أنت ناقل؟{' '}
            <Link href="/carrier-login" className="underline">
              سجل دخولك كناقل من هنا
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
