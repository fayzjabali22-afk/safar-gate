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
  
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const roleFromUrl = searchParams.get('role');
  const role = roleFromUrl === 'carrier' ? 'carrier' : 'traveler';

  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState<'phone' | 'name'>('phone');
  
  // State for the legal pop-up
  const [showLegalDialog, setShowLegalDialog] = useState(false);


  useEffect(() => {
    if (auth) ensureAnonymousAuth(auth);
  }, [auth]);

  const handlePrimaryAction = () => {
    // 1. مرحلة الهاتف: فقط استدعاء دالة الفحص (التي سنعدلها في الأمر القادم)
    if (step === 'phone') {
        handleCheckPhone();
        return;
    }

    // 2. مرحلة الاسم: هنا نطبق الشرط الصارم
    if (step === 'name') {
       if (!name || !isNameValid(name)) {
         toast({ 
           title: "الاسم غير مكتمل", 
           description: "يرجى كتابة الاسم الرباعي مطابقاً للهوية الشخصية.", 
           variant: "destructive" 
         });
         return;
       }
       // 3. الإقرار يظهر هنا حصراً (مرة واحدة)
       setShowLegalDialog(true);
    }
  };
  
  const handleProceedAfterLegal = () => {
      // This is the actual logic that runs after user agrees
      if(step === 'phone') {
          handleCheckPhone();
      } else {
          handleRegister();
      }
  }

  const handleCheckPhone = async () => {
    if (!firestore) return;
    setIsLoading(true);
    try {
      const cleanPhone = phone.replace(/\s/g, '');
      const existingUser = await getUserByPhone(firestore, cleanPhone);

      if (existingUser) {
        const userRole = (existingUser as any).role || 'traveler';
        toast({ title: "مرحباً بعودتك", description: "جاري الدخول..." });
        
        if (userRole === 'carrier') router.push('/carrier');
        else router.push('/dashboard');
      } else {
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

  const handleRegister = async () => {
    if (!firestore || !auth) return;
    setIsLoading(true);
    try {
      const cleanPhone = phone.replace(/\s/g, '');
      await registerDirectUser(firestore, auth, { phone: cleanPhone, name, role });
      
      toast({ title: "تم الحفظ بنجاح", description: "أهلاً بك في سفريات" });
      
      if (role === 'carrier') router.push('/carrier');
      else router.push('/dashboard');

    } catch (error) {
      console.error("Registration Error:", error);
      toast({
        title: "فشل التسجيل",
        description: "حدث خطأ أثناء إنشاء حسابك. الرجاء المحاولة مرة أخرى.",
        variant: "destructive"
      });
      // Do not proceed with navigation if registration fails.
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
                <Input 
                  id="phone"
                  placeholder="0790000000" 
                  value={phone} 
                  onChange={(e) => setPhone(e.target.value)} 
                  className="text-lg h-12 text-left pl-4 tracking-widest bg-background/50"
                  dir="ltr"
                  type="tel"
                  disabled={isLoading || step === 'name'}
                />
              </div>
              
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
                  <AlertDialogAction onClick={handleProceedAfterLegal} disabled={isLoading}>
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
