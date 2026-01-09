'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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

export default function LoginPage() {
  const router = useRouter();
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [step, setStep] = useState<'INPUT' | 'SETUP'>('INPUT');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('traveler');
  const [isLoading, setIsLoading] = useState(false);

  // PWA Experience: Auto-connect to DB
  useEffect(() => {
    if (auth) ensureAnonymousAuth(auth);
  }, [auth]);

  const handleLogin = async () => {
    if (!phone || !firestore) return;
    if (phone.length < 9) {
        toast({ title: "رقم الهاتف قصير جداً", variant: "destructive" });
        return;
    }

    setIsLoading(true);
    try {
      // 1. Search for User
      const existingUser = await getUserByPhone(firestore, phone);
      
      if (existingUser) {
        // 2. Found -> Smart Routing
        const userRole = (existingUser as any).role || 'traveler';
        toast({ title: "تم التعرف عليك", description: "جاري الدخول..." });
        
        if (userRole === 'admin' || userRole === 'owner') {
            router.push('/admin');
        } else if (userRole === 'carrier') {
            router.push('/carrier/opportunities');
        } else {
            router.push('/history'); // Correct dashboard for Traveler
        }
      } else {
        // 3. Not Found -> Setup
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
    if (!name) {
        toast({ title: "الاسم مطلوب", variant: "destructive" });
        return;
    }
    if (!auth || !firestore) return;

    setIsLoading(true);
    try {
      await registerDirectUser(firestore, auth, { phone, name, role });
      
      // --- CARRIER ALERT LOGIC ---
      if (role === 'carrier') {
        toast({ 
            title: "تم إنشاء حساب الناقل ✅", 
            description: "تنبيه: يرجى استكمال بيانات المركبة لبدء العمل.",
            duration: 6000,
            action: (
              <ToastAction altText="profile" onClick={() => router.push('/carrier/profile')}>
                أكمل ملفي
              </ToastAction>
            ),
        });
        router.push('/carrier/opportunities');
      } else {
        toast({ title: "تم التسجيل بنجاح", description: "رحلة سعيدة!" });
        router.push('/history');
      }
      
    } catch (error) {
      toast({ title: "فشل الحفظ", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4" dir="rtl">
      <Card className="w-full max-w-md shadow-lg border-t-4 border-primary">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-2">
            <Smartphone className="w-6 h-6 text-primary" />
          </div>
          <CardTitle className="text-2xl font-bold text-primary">سفريات</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">بوابة الدخول الموحد</p>
        </CardHeader>
        
        <CardContent className="space-y-6 pt-4">
          
          {step === 'INPUT' && (
            <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2">
              <div className="space-y-2">
                <Label className="text-base">رقم الهاتف</Label>
                <div className="relative">
                    <Input 
                    placeholder="مثال: 0790000000" 
                    value={phone} 
                    onChange={(e) => setPhone(e.target.value)} 
                    className="text-lg h-12 text-left pl-4 tracking-widest"
                    dir="ltr"
                    type="tel"
                    />
                </div>
              </div>
              <Button className="w-full h-12 text-lg" onClick={handleLogin} disabled={isLoading}>
                {isLoading ? <Loader2 className="animate-spin ml-2" /> : <ArrowRight className="ml-2" />}
                دخول
              </Button>
            </div>
          )}

          {step === 'SETUP' && (
            <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4">
              <div className="bg-blue-50 p-3 rounded-md text-blue-800 text-sm text-center border border-blue-100 flex items-center gap-2 justify-center">
                 <Info className="w-4 h-4" />
                 <span>هذه أول زيارة لك. من أنت؟</span>
              </div>
              
              <div className="space-y-2">
                <Label>الاسم الكريم</Label>
                <Input placeholder="الاسم" value={name} onChange={(e) => setName(e.target.value)} className="h-11" />
              </div>
              
              <div className="space-y-3">
                <Label>صفتك:</Label>
                <RadioGroup value={role} onValueChange={setRole} className="flex gap-3">
                  <div className={`flex items-center space-x-2 p-3 rounded-lg flex-1 border cursor-pointer transition-all ${role === 'traveler' ? 'bg-primary/10 border-primary' : 'bg-white hover:bg-gray-50'}`}>
                    <RadioGroupItem value="traveler" id="r1" />
                    <Label htmlFor="r1" className="cursor-pointer mr-2 flex-1 font-medium">مسافر 🎒</Label>
                  </div>
                  <div className={`flex items-center space-x-2 p-3 rounded-lg flex-1 border cursor-pointer transition-all ${role === 'carrier' ? 'bg-primary/10 border-primary' : 'bg-white hover:bg-gray-50'}`}>
                    <RadioGroupItem value="carrier" id="r2" />
                    <Label htmlFor="r2" className="cursor-pointer mr-2 flex-1 font-medium">ناقل 🚕</Label>
                  </div>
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
