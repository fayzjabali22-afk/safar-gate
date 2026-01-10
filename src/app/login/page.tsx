'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth, useFirestore } from '@/firebase';
import { ensureAnonymousAuth, getUserByPhone, registerDirectUser } from '@/firebase/non-blocking-login';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from "@/components/ui/label";
import { Loader2, ArrowRight, UserCheck, Smartphone, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { ToastAction } from '@/components/ui/toast';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Logo } from '@/components/logo';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'traveler' | 'carrier'>('traveler');
  const [isLoading, setIsLoading] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);

  useEffect(() => {
    if (auth) ensureAnonymousAuth(auth);
  }, [auth]);

  useEffect(() => {
    const roleFromUrl = searchParams.get('role');
    if (roleFromUrl === 'carrier') {
      setRole('carrier');
    } else {
      setRole('traveler');
    }
  }, [searchParams]);

  const handlePrimaryAction = async () => {
    if (!phone || !firestore) {
      toast({ title: "رقم الهاتف مطلوب", variant: "destructive" });
      return;
    }
    if (phone.length < 9) {
      toast({ title: "رقم الهاتف قصير جداً", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    try {
      const existingUser = await getUserByPhone(firestore, phone);
      if (existingUser) {
        const userRole = (existingUser as any).role || 'traveler';
        toast({ title: "تم التعرف عليك", description: "جاري الدخول..." });
        
        if (userRole === 'admin' || userRole === 'owner') router.push('/admin');
        else if (userRole === 'carrier') router.push('/carrier');
        else router.push('/dashboard');
      } else {
        setIsNewUser(true);
        toast({ title: "رقم جديد", description: "أهلاً بك، يرجى إدخال اسمك." });
      }
    } catch (error) {
      console.error(error);
      toast({ title: "خطأ في الاتصال", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!name || !auth || !firestore) {
      toast({ title: "الاسم مطلوب", variant: "destructive" });
      return;
    }
    setIsLoading(true);
    try {
      await registerDirectUser(firestore, auth, { phone, name, role });
      
      if (role === 'carrier') {
        toast({ 
            title: "تم إنشاء حساب الناقل ✅", 
            description: "تنبيه: يرجى استكمال بيانات المركبة.",
            duration: 6000,
            action: (
              <ToastAction altText="profile" onClick={() => router.push('/carrier/profile')}>
                أكمل ملفي
              </ToastAction>
            ),
        });
        router.push('/carrier');
      } else {
        toast({ title: "تم التسجيل بنجاح" });
        router.push('/dashboard');
      }
    } catch (error) {
      toast({ title: "فشل الحفظ", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const bgImage = PlaceHolderImages.find((img) => img.id === 'login-background');

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center px-4 py-8 md:px-0" dir="rtl">
      {bgImage && (
        <Image
          src={bgImage.imageUrl}
          alt={bgImage.description}
          fill
          className="absolute inset-0 -z-10 h-full w-full object-cover"
          data-ai-hint={bgImage.imageHint}
          priority
        />
      )}
      <div className="absolute inset-0 -z-10 bg-black/60" />

      <div className="absolute top-4 right-4 z-10">
        <Link href="/" className="text-white hover:text-primary transition-colors flex items-center gap-2">
          <ArrowRight className="h-5 w-5" />
          <span>العودة</span>
        </Link>
      </div>

      <Card className="w-full max-w-md shadow-2xl border-white/10 bg-card/90 backdrop-blur-md">
        <CardHeader className="text-center pb-4">
          <div className="flex justify-center">
            <Logo />
          </div>
          <CardTitle className="text-2xl font-bold text-primary pt-2">بوابة الدخول الموحد</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
             أهلاً بك عزيزي ال{role === 'carrier' ? 'ناقل' : 'مسافر'}، أدخل رقم الهاتف للمتابعة
          </p>
        </CardHeader>
        
        <CardContent className="space-y-6 pt-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">رقم الهاتف</Label>
              <Input 
                id="phone"
                placeholder="0790000000" 
                value={phone} 
                onChange={(e) => setPhone(e.target.value)} 
                className="text-lg h-12 text-left pl-4 tracking-widest bg-background/50"
                dir="ltr"
                type="tel"
                disabled={isLoading}
              />
            </div>
            
            {isNewUser && (
              <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                <Label htmlFor="name">الاسم الكريم</Label>
                <Input 
                  id="name"
                  placeholder="الاسم الكامل" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  className="h-11 bg-background/50" 
                  disabled={isLoading}
                />
              </div>
            )}

            <Button 
              className="w-full h-12 text-lg" 
              onClick={isNewUser ? handleRegister : handlePrimaryAction} 
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="animate-spin ml-2" />
              ) : isNewUser ? (
                <UserCheck className="ml-2" />
              ) : (
                <ArrowRight className="ml-2" />
              )}
              {isNewUser ? 'حفظ وبدء الرحلة' : 'دخول / متابعة'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
    return (
        <Suspense fallback={<div className="flex h-screen items-center justify-center bg-background"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>}>
            <LoginContent />
        </Suspense>
    )
}
