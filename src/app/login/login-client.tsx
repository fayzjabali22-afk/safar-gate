
'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, ArrowRight, UserPlus, ShieldCheck, Phone } from 'lucide-react';
import { useLogin } from '@/hooks/use-login';

/**
 * @file src/app/login/login-client.tsx
 * @description UNIFIED LOGIN GATEWAY [STERILIZED CMD-339]
 * Fixed: 404 error by removing invalid '/login-client' redirect.
 * Enforces SPA state-based rendering within the /login route.
 * Protocol 13: Full PWA responsive UI.
 */
export default function LoginPhone() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [roleFromUrl, setRoleFromUrl] = useState<string | null>(null);

  const {
    step,
    loading,
    formData,
    returningUser,
    setFormData,
    handleCheckPhone,
    handleRegister,
    handleReturningUserLogin,
    resetToPhoneStep,
  } = useLogin();

  useEffect(() => {
    const role = searchParams.get('role');
    if (role === 'carrier' || role === 'traveler') {
      setRoleFromUrl(role);
      setFormData((prev) => ({ ...prev, role: role as any }));
    } else {
      router.replace('/');
    }
  }, [searchParams, setFormData, router]);

  if (!roleFromUrl) return null;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-background" dir="rtl">
      <div className="w-full max-w-md space-y-8 animate-in fade-in duration-500">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-primary">نظام سفريات</h2>
          <p className="text-muted-foreground mt-2">بوابة الدخول الموحدة السيادية</p>
        </div>

        <div className="bg-card p-6 rounded-2xl border shadow-xl relative overflow-hidden">
          {/* Progress Indicator */}
          <div className="absolute top-0 left-0 h-1 bg-primary/20 w-full">
            <div 
              className="h-full bg-primary transition-all duration-500" 
              style={{ width: step === 'phone' ? '33%' : step === 'name' ? '66%' : '100%' }}
            />
          </div>

          {/* STEP 1: Phone Entry */}
          {step === 'phone' && (
            <div className="space-y-6 pt-2">
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Phone className="h-4 w-4" /> رقم الهاتف
                </Label>
                <Input
                  type="tel"
                  placeholder="079xxxxxxx"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="text-left ltr h-12 text-lg font-mono"
                  disabled={loading}
                />
                <p className="text-[10px] text-muted-foreground">أدخل رقم هاتفك المسجل أو ابدأ كمستخدم جديد.</p>
              </div>

              <div className="flex gap-2">
                <Button
                  className="flex-1 h-12 font-bold"
                  onClick={handleCheckPhone}
                  disabled={loading || formData.phone.length < 9}
                >
                  {loading ? <Loader2 className="animate-spin" /> : 'التالي'}
                </Button>
                <Button
                  variant="outline"
                  className="w-20 h-12"
                  onClick={() => router.push('/')}
                  disabled={loading}
                >
                  عودة
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2: New User Registration */}
          {step === 'name' && (
            <div className="space-y-6 pt-2 animate-in slide-in-from-left-4">
              <div className="flex items-center gap-2 text-primary font-bold mb-4">
                <UserPlus className="h-5 w-5" />
                <span>إنشاء حساب جديد كـ {formData.role === 'carrier' ? 'ناقل' : 'مسافر'}</span>
              </div>
              
              <div className="space-y-2">
                <Label>الاسم الكامل (كما في الهوية)</Label>
                <Input
                  placeholder="أدخل اسمك الثلاثي"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  className="h-12"
                  disabled={loading}
                />
              </div>

              <div className="flex items-start gap-2 bg-muted/30 p-3 rounded-lg border border-dashed">
                <Checkbox 
                  id="agreed" 
                  checked={formData.agreed} 
                  onCheckedChange={(val) => setFormData({...formData, agreed: !!val})} 
                />
                <label htmlFor="agreed" className="text-xs leading-tight cursor-pointer select-none">
                  أوافق على شروط الخدمة وسياسة الخصوصية الخاصة بنظام سفريات.
                </label>
              </div>

              <div className="flex flex-col gap-2">
                <Button
                  className="w-full h-12 font-bold bg-primary"
                  onClick={handleRegister}
                  disabled={loading || formData.firstName.length < 3 || !formData.agreed}
                >
                  {loading ? <Loader2 className="animate-spin" /> : 'إكمال التسجيل والدخول'}
                </Button>
                <Button variant="ghost" size="sm" onClick={resetToPhoneStep} disabled={loading}>
                  <ArrowRight className="ml-2 h-4 w-4" /> تعديل رقم الهاتف
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: Returning User Authentication */}
          {step === 'authenticate' && (
            <div className="space-y-6 pt-2 text-center animate-in zoom-in-95">
              <div className="flex flex-col items-center gap-3">
                <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center">
                  <ShieldCheck className="h-10 w-10 text-primary" />
                </div>
                <div>
                  <h3 className="text-xl font-bold">مرحباً بك مجدداً</h3>
                  <p className="text-sm text-muted-foreground">{returningUser?.firstName}</p>
                </div>
              </div>

              <div className="bg-muted/20 p-4 rounded-xl text-sm border">
                لقد وجدنا حسابك المسجل برقم <span className="font-mono font-bold">{formData.phone}</span> كـ <span className="font-bold text-primary">{returningUser?.role === 'carrier' ? 'ناقل' : 'مسافر'}</span>.
              </div>

              <div className="flex flex-col gap-2">
                <Button
                  className="w-full h-12 font-bold"
                  onClick={handleReturningUserLogin}
                  disabled={loading}
                >
                  {loading ? <Loader2 className="animate-spin" /> : 'دخول سريع للميدان'}
                </Button>
                <Button variant="ghost" size="sm" onClick={resetToPhoneStep} disabled={loading}>
                  <ArrowRight className="ml-2 h-4 w-4" /> ليس حسابي؟ تغيير الرقم
                </Button>
              </div>
            </div>
          )}
        </div>
        
        <p className="text-center text-[10px] text-muted-foreground px-10">
          بالدخول إلى النظام، أنت توافق على قوانين السيادة الميدانية وبروتوكولات "سفريات" المعتمدة.
        </p>
      </div>
    </div>
  );
}
