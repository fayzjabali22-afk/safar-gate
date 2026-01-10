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
import { Loader2, ArrowRight, UserCheck, ArrowLeft, ShieldCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Logo } from '@/components/logo';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const JORDAN_PHONE_REGEX = /^\+9627[789]\d{7}$/; 
const isNameValid = (fullName: string) => fullName.trim().split(/\s+/).length >= 4;

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  // 1. منطق الدولة (State) مع البادئة الثابتة
  const PREFIX = '+962';
  const [phone, setPhone] = useState(PREFIX);

  // 2. معالج التغيير (يمنع الصفر ويقبل الأرقام فقط)
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // نأخذ ما كتبه المستخدم
    let inputValue = e.target.value;
    // ننظف أي شيء ليس رقماً
    let numericValue = inputValue.replace(/[^0-9]/g, '');

    // نمنع كتابة الصفر في البداية
    if (numericValue.startsWith('0')) {
      numericValue = numericValue.substring(1);
    }

    // نقيد الطول بـ 9 أرقام (لأن 79xxxxxxx هو 9 خانات)
    numericValue = numericValue.slice(0, 9);

    // نخزن الرقم كاملاً (الدولي) في الحالة
    setPhone(PREFIX + numericValue);
  };
  
  const [name, setName] = useState('');
  const roleFromUrl = searchParams.get('role');
  const role = roleFromUrl === 'carrier' ? 'carrier' : 'traveler';

  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState<'phone' | 'name'>('phone');
  
  const [showLegalDialog, setShowLegalDialog] = useState(false);

  useEffect(() => {
    if (auth) ensureAnonymousAuth(auth);
  }, [auth]);

  const handlePrimaryAction = () => {
    if (step === 'phone') {
        handleCheckPhone();
        return;
    }

    if (step === 'name') {
       if (!name || !isNameValid(name)) {
         toast({ 
           title: "الاسم غير مكتمل", 
           description: "يرجى كتابة الاسم الرباعي مطابقاً للهوية الشخصية.", 
           variant: "destructive" 
         });
         return;
       }
       setShowLegalDialog(true);
    }
  };
  
  const handleCheckPhone = async () => {
    if (!firestore) return;
    
    // التحقق: البادئة (4) + الرقم (9) = 13 خانة
    if (phone.length !== 13) {
      toast({ 
        title: "الرقم غير مكتمل", 
        description: "يرجى إدخال 9 أرقام صحيحة بعد الرمز الدولي.", 
        variant: "destructive" 
      });
      return;
    }

    setIsLoading(true);
    try {
      const existingUser = await getUserByPhone(firestore, phone);

      if (existingUser) {
        const dbRole = (existingUser as any).role;
        
        // حارس البوابة (فصل الأدوار)
        if (dbRole !== role) {
           toast({ 
             title: "دخول مرفوض", 
             description: `هذا الرقم مسجل بحساب "${dbRole === 'carrier' ? 'ناقل' : 'مسافر'}". لا يمكنك الدخول من هذه البوابة.`, 
             variant: "destructive" 
           });
           setIsLoading(false);
           return;
        }
        
        toast({ title: "مرحباً", description: "جاري الدخول..." });
        if (dbRole === 'carrier') router.push('/carrier');
        else router.push('/dashboard');

      } else {
        setStep('name'); 
      }
    } catch (error) {
      console.error(error);
      toast({ title: "خطأ في الاتصال", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!firestore || !auth) return;
    setIsLoading(true);
    try {
      // نرسل phone (الذي يحتوي على +962)
      await registerDirectUser(firestore, auth, { phone, name, role });
      
      toast({ title: "تم إنشاء الحساب", description: "أهلاً بك في سفريات" });
      
      if (role === 'carrier') router.push('/carrier');
      else router.push('/dashboard');

    } catch (error) {
      console.error("Registration Error:", error);
      toast({ title: "فشل التسجيل", description: "حاول مرة أخرى", variant: "destructive" });
    } finally {
      setIsLoading(false);
      setShowLegalDialog(false);
    }
  };

  const bgImage = PlaceHolderImages.find((img) => img.id === 'login-background');

  return (
    <>
      <div className="relative flex min-h-screen w-full flex-col items-center justify-center px-4 py-8 md:px-0" dir="rtl">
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
              
              <div className="space-y-2">
                <Label htmlFor="phone">رقم الهاتف</Label>
                
                {/* 3. القفل البصري مع خاصية pointer-events-none */}
                <div className="relative" dir="ltr">
                  <div className="absolute top-0 left-0 h-12 flex items-center justify-center bg-muted/20 border-r border-input px-3 text-muted-foreground font-bold tracking-wider rounded-l-md z-10 select-none pointer-events-none">
                    🇯🇴 +962
                  </div>
                  
                  <Input 
                    id="phone"
                    placeholder="79 000 0000" 
                    // نعرض الرقم بدون البادئة
                    value={phone.substring(4)} 
                    onChange={handlePhoneChange}
                    className="text-lg h-12 text-left pl-24 tracking-widest font-mono bg-background" 
                    dir="ltr"
                    type="tel"
                    disabled={isLoading || step === 'name'}
                  />
                </div>
                <p className="text-[10px] text-muted-foreground text-right mx-1">
                  * النظام يضيف الرمز الدولي تلقائياً. اكتب رقمك بدون الصفر.
                </p>
              </div>
              
              {step === 'name' && (
                <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                  <Label htmlFor="name">الاسم الكريم</Label>
                  <Input 
                    id="name"
                    placeholder="الاسم الكامل (4 مقاطع)" 
                    value={name} 
                    onChange={(e) => setName(e.target.value)} 
                    className="h-11 bg-background/50" 
                    disabled={isLoading}
                  />
                </div>
              )}

              <Button 
                className="w-full h-12 text-lg" 
                onClick={handlePrimaryAction} 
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
              
              <div className="text-center text-xs text-muted-foreground px-4">
                  بالنقر على "متابعة"، أنت توافق على 
                  <Link href="/terms" className="underline hover:text-primary"> شروط الاستخدام</Link> و 
                  <Link href="/privacy" className="underline hover:text-primary"> سياسة الخصوصية</Link>.
              </div>

              {step === 'name' && (
                  <button 
                      onClick={() => setStep('phone')}
                      className="w-full text-center text-xs text-muted-foreground hover:text-primary"
                  >
                      تغيير رقم الهاتف
                  </button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={showLegalDialog} onOpenChange={setShowLegalDialog}>
          <AlertDialogContent dir="rtl">
              <AlertDialogHeader>
                  <AlertDialogTitle className="flex items-center gap-2">
                    <ShieldCheck className="h-6 w-6 text-primary"/>
                    إقرار مسؤولية وإخلاء طرف
                  </AlertDialogTitle>
                  <AlertDialogDescription className="text-right pt-4 !text-base">
                      أقر أنا المستخدم بمسؤوليتي القانونية الكاملة عن صحة البيانات المدخلة. كما أقر بعلمي التام بأن منصة سفريات هي <strong>وسيط تقني فقط</strong> للربط بين الطرفين، ولا تتحمل أي مسؤولية مدنية أو جنائية عن أي خلافات، أضرار، أو <strong>سوء تفاهم</strong> قد ينشأ بين الناقل والمسافر. استخدامي للمنصة يعني موافقتي التامة على هذا الإقرار وشروط الاستخدام.
                  </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter className="gap-2 sm:gap-0 pt-4">
                  <AlertDialogCancel>تراجع</AlertDialogCancel>
                  <AlertDialogAction onClick={handleRegister} disabled={isLoading}>
                      {isLoading && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                      موافق ومتابعة
                  </AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default function LoginPage() {
    return (
        <Suspense fallback={<div className="flex h-screen items-center justify-center bg-background"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>}>
            <LoginContent />
        </Suspense>
    )
}
