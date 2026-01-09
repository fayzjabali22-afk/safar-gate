
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth, useFirestore } from '@/firebase'; 
import { ensureAnonymousAuth, getUserByPhone, registerDirectUser } from '@/firebase/non-blocking-login';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Loader2, ArrowRight, UserCheck, Smartphone, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { ToastAction } from '@/components/ui/toast';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Logo } from '@/components/logo';

export default function LoginPage() {
  const router = useRouter();
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const bgImage = PlaceHolderImages.find((img) => img.id === 'login-background');

  const [step, setStep] = useState<'INPUT' | 'SETUP'>('INPUT');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('traveler');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (auth) ensureAnonymousAuth(auth);
  }, [auth]);

  // --- LOGIC FROM ORDER 14 (RESTORED) ---
  const handleLogin = async () => {
    if (!phone || !firestore) return;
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
        setStep('SETUP');
        toast({ title: "رقم جديد", description: "أهلاً بك، يرجى تحديد هويتك." });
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
      
      // Carrier Alert Logic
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

  // --- VISUALS FROM YOUR LATEST REQUEST (APPLIED) ---
  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center px-4 py-8 md:px-0" dir="rtl">
      
      {/* 1. Background Consistency */}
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

      {/* 2. Back Button Consistency */}
      <div className="absolute top-4 right-4 z-10">
        <Link href="/" className="text-white hover:text-primary transition-colors flex items-center gap-2">
          <ArrowRight className="h-5 w-5" />
          <span>العودة</span>
        </Link>
      </div>

      <Card className="w-full max-w-md shadow-2xl border-white/10 bg-card/90 backdrop-blur-md">
        <CardHeader className="text-center pb-4">
           {/* 3. Logo Consistency */}
          <div className="flex justify-center">
            <Logo />
          </div>
          <CardTitle className="text-2xl font-bold text-primary pt-2">بوابة الدخول الموحد</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">أدخل رقم الهاتف للمتابعة</p>
        </CardHeader>
        
        <CardContent className="space-y-6 pt-4">
          {step === 'INPUT' && (
            <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2">
              <div className="space-y-2">
                <Label className="text-base text-center block">رقم الهاتف</Label>
                <div className="relative">
                    <Input 
                    placeholder="0790000000" 
                    value={phone} 
                    onChange={(e) => setPhone(e.target.value)} 
                    className="text-lg h-12 text-left pl-4 tracking-widest bg-background/50"
                    dir="ltr"
                    type="tel" 
                    />
                </div>
              </div>
              <Button className="w-full h-12 text-lg" onClick={handleLogin} disabled={isLoading}>
                {isLoading ? <Loader2 className="animate-spin ml-2" /> : <ArrowRight className="ml-2" />}
                دخول آمن
              </Button>
            </div>
          )}

          {step === 'SETUP' && (
            <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4">
              <div className="bg-blue-900/50 p-3 rounded-md text-blue-200 text-sm text-center border border-blue-700 flex items-center gap-2 justify-center">
                 <Info className="w-4 h-4" />
                 <span>رقم جديد! عرفنا بنفسك</span>
              </div>
              
              <div className="space-y-2">
                <Label>الاسم الكريم</Label>
                <Input placeholder="الاسم" value={name} onChange={(e) => setName(e.target.value)} className="h-11 bg-background/50" />
              </div>
              
              <div className="space-y-3">
                <Label>صفتك:</Label>
                <RadioGroup value={role} onValueChange={setRole} className="flex gap-3">
                  <Label htmlFor="r1" className={`flex items-center space-x-2 p-3 rounded-lg flex-1 border cursor-pointer transition-all ${role === 'traveler' ? 'bg-primary/20 border-primary text-primary-foreground' : 'bg-background/50 hover:bg-background/80'}`}>
                    <RadioGroupItem value="traveler" id="r1" />
                    <span className="mr-2 flex-1 font-medium">مسافر 🎒</span>
                  </Label>
                  <Label htmlFor="r2" className={`flex items-center space-x-2 p-3 rounded-lg flex-1 border cursor-pointer transition-all ${role === 'carrier' ? 'bg-primary/20 border-primary text-primary-foreground' : 'bg-background/50 hover:bg-background/80'}`}>
                    <RadioGroupItem value="carrier" id="r2" />
                    <span className="mr-2 flex-1 font-medium">ناقل 🚕</span>
                  </Label>
                </RadioGroup>
              </div>
              
              <Button className="w-full h-12 text-lg mt-2" onClick={handleRegister} disabled={isLoading}>
                {isLoading ? <Loader2 className="animate-spin" /> : <UserCheck className="ml-2" />}
                حفظ وبدء الرحلة
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

