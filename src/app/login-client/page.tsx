'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { User, Ship, Loader2 } from 'lucide-react';
import { useLogin } from '@/hooks/use-login';

export default function LoginStep2() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [role, setRole] = useState<string | null>(null);

  const {
    formData,
    setFormData,
    loading,
    handleRegister,
    returningUser,
    handleReturningUserLogin,
    resetToPhoneStep,
  } = useLogin();

  // جلب الـ role من URL
  useEffect(() => {
    const roleFromUrl = searchParams.get('role');
    if (roleFromUrl === 'carrier' || roleFromUrl === 'traveler') {
      setRole(roleFromUrl);
      setFormData((prev) => ({ ...prev, role: roleFromUrl }));
    } else {
      router.replace('/');
    }
  }, [searchParams, setFormData, router]);

 useEffect(() => {
  const agreed = localStorage.getItem('termsAgreed');

  if (agreed === 'true') {
    setFormData((prev) => ({
      ...prev,
      agreed: true,
    }));

    localStorage.removeItem('termsAgreed');
  }
}, []);
console.log(formData);

useEffect(() => {
  const savedName = localStorage.getItem('tempFirstName');
  if (savedName) {
    setFormData((prev) => ({ ...prev, firstName: savedName }));
  }
}, []);


  if (!role) return null;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-background" dir="rtl">
      <div className="w-full max-w-md space-y-8">
         <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight">
            نظام سفريات
          </h2>
          <p className="text-muted-foreground mt-2">
            بوابة الدخول الموحدة
          </p>
        </div>
        <div className="space-y-6 bg-card p-6 rounded-xl border shadow-sm">
          {/* STEP 2 */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>الاسم الرباعي</Label>
              
              <Input
  placeholder="الاسم الكامل"
  value={formData.firstName}
  onChange={(e) => {
    const value = e.target.value;
    setFormData({ ...formData, firstName: value });
    localStorage.setItem('tempFirstName', value); // حفظ مؤقت
  }}
  disabled={loading}
/>

            </div>

            <div className="border rounded-lg p-4 text-center flex flex-col items-center gap-2 bg-primary/10 border-primary">
              {formData.role === 'carrier' ? (
                <>
                  <Ship className="h-8 w-8 text-primary" />
                  <span className="font-bold">ناقل</span>
                </>
              ) : (
                <>
                  <User className="h-8 w-8 text-primary" />
                  <span className="font-bold">مسافر</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
            
              <Checkbox
  id="terms"
  checked={formData.agreed}
  onCheckedChange={() => {
    router.push('/terms?from=login-client');
  }}
  disabled={loading}
/>

              <Label htmlFor="terms">أوافق على الشروط والأحكام</Label>
            </div>

            <Button
              className="w-full"
              onClick={handleRegister}
              disabled={loading || !formData.firstName || !formData.agreed}
            >
              {loading ? <Loader2 className="animate-spin" /> : 'تسجيل ودخول'}
            </Button>
          </div>

          {/* STEP 3 */}
          {returningUser && (
            <div className="space-y-6 text-center animate-in fade-in">
              <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
                <User className="h-8 w-8 text-primary" />
              </div>

              <h3 className="text-xl font-bold">مرحباً بعودتك، {returningUser.firstName}</h3>
              <p className="text-muted-foreground text-sm">
                تم التعرف على حسابك كـ "{returningUser.role === 'carrier' ? 'ناقل' : 'مسافر'}".
              </p>

              <Button className="w-full" onClick={handleReturningUserLogin} disabled={loading}>
                {loading ? <Loader2 className="animate-spin" /> : 'دخول إلى حسابي'}
              </Button>

              <Button variant="outline" className="w-full" onClick={resetToPhoneStep} disabled={loading}>
                استخدام رقم آخر
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
