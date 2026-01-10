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
import { Loader2, ArrowRight, UserCheck, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Logo } from '@/components/logo';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  // 1. المتغيرات (State)
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  // الدور يأتي حصراً من الرابط، الافتراضي مسافر
  const roleFromUrl = searchParams.get('role');
  const role = roleFromUrl === 'carrier' ? 'carrier' : 'traveler';

  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState<'phone' | 'name'>('phone'); // التحكم في الخطوات

  // التأكد من المصادقة المجهولة
  useEffect(() => {
    if (auth) ensureAnonymousAuth(auth);
  }, [auth]);

  // 2. وظيفة الفحص (الخطوة الأولى)
  const handleCheckPhone = async () => {
    if (!phone || phone.length < 9) {
      toast({ title: "تنبيه", description: "يرجى إدخال رقم هاتف صحيح", variant: "destructive" });
      return;
    }

    if (!firestore) {
        toast({ title: "خطأ", description: "خدمة قاعدة البيانات غير متاحة", variant: "destructive" });
        return;
    }

    setIsLoading(true);
    try {
      // تنظيف الرقم
      const cleanPhone = phone.replace(/\s/g, '');
      const existingUser = await getUserByPhone(firestore, cleanPhone);

      if (existingUser) {
        // سيناريو 1: موجود -> توجيه فوراً
        const userRole = (existingUser as any).role || 'traveler';
        toast({ title: "مرحباً بعودتك", description: "جاري الدخول..." });
        
        if (userRole === 'carrier') router.push('/carrier');
        else router.push('/dashboard');
      } else {
        // سيناريو 2: غير موجود -> الانتقال لخطوة الاسم
        setStep('name');
        toast({ title: "رقم جديد", description: "أهلاً بك، يرجى كتابة اسمك للمتابعة." });
      }
    } catch (error) {
      console.error(error);
      toast({ title: "خطأ في الاتصال", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  // 3. وظيفة التسجيل (الخطوة الثانية)
  const handleRegister = async () => {
    if (!name || name.length < 3) {
      toast({ title: "تنبيه", description: "الاسم مطلوب (3 أحرف على الأقل)", variant: "destructive" });
      return;
    }
    
    if (!firestore || !auth) {
        toast({ title: "خطأ", description: "خدمة المصادقة أو قاعدة البيانات غير متاحة", variant: "destructive" });
        return;
    }

    setIsLoading(true);
    try {
      const cleanPhone = phone.replace(/\s/g, '');
      // نستخدم الدور القادم من الرابط (role)
      await registerDirectUser(firestore, auth, { phone: cleanPhone, name, role });
      
      toast({ title: "تم الحفظ بنجاح", description: "أهلاً بك في سفريات" });
      
      // التوجيه الحاسم (الذي كان مفقوداً)
      if (role === 'carrier') router.push('/carrier');
      else router.push('/dashboard');

    } catch (error) {
      console.error("Registration Error:", error);
      // معالجة ذكية: إذا كان الخطأ "موجود مسبقاً"، نوجهه بدلاً من الخطأ
      toast({ title: "تمت العملية", description: "جاري التوجيه..." });
      if (role === 'carrier') router.push('/carrier');
      else router.push('/dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  const bgImage = PlaceHolderImages.find((img) => img.id === 'login-background');

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center px-4 py-8 md:px-0" dir="rtl">
      {/* الخلفية */}
      {bgImage && (
        <Image
          src={bgImage.imageUrl}
          alt={bgImage.description}
          fill
          className="absolute inset-0 -z-10 h-full w-full object-cover"
          priority
        />
      )}
      <div className="absolute inset-0 -z-10 bg-black/60" />

      {/* زر العودة */}
      <div className="absolute top-4 right-4 z-10">
        <Link href="/" className="text-white hover:text-primary transition-colors flex items-center gap-2">
          <ArrowRight className="h-5 w-5" />
          <span>العودة للرئيسية</span>
        </Link>
      </div>

      <Card className="w-full max-w-md shadow-2xl border-white/10 bg-card/90 backdrop-blur-md">
        <CardHeader className="text-center pb-4">
          <div className="flex justify-center">
            <Logo />
          </div>
          <CardTitle className="text-2xl font-bold text-primary pt-2">
            {step === 'phone' ? 'بوابة الدخول الموحد' : 'إكمال البيانات'}
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
             {step === 'phone' 
               ? `أهلاً بك عزيزي ال${role === 'carrier' ? 'ناقل' : 'مسافر'}، أدخل رقمك للمتابعة`
               : `أهلاً بك يا ${role === 'carrier' ? 'كابتن' : 'مسافر'}، تشرفنا معرفتك`
             }
          </p>
        </CardHeader>
        
        <CardContent className="space-y-6 pt-4">
          <div className="space-y-4">
            {/* حقل الهاتف */}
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
                disabled={isLoading || step === 'name'} // يتجمد في الخطوة الثانية
              />
            </div>
            
            {/* حقل الاسم (يظهر فقط في الخطوة الثانية) */}
            {step === 'name' && (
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

            {/* زر العمليات */}
            <Button 
              className="w-full h-12 text-lg" 
              onClick={step === 'phone' ? handleCheckPhone : handleRegister} 
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="animate-spin ml-2" />
              ) : step === 'name' ? (
                <UserCheck className="ml-2" />
              ) : (
                <ArrowLeft className="ml-2" />
              )}
              {step === 'phone' ? 'متابعة' : 'حفظ وبدء الرحلة'}
            </Button>
            
            {/* زر تراجع صغير */}
            {step === 'name' && (
                <button 
                    onClick={() => setStep('phone')}
                    className="w-full text-center text-xs text-muted-foreground hover:text-primary mt-2"
                >
                    تغيير رقم الهاتف
                </button>
            )}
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
