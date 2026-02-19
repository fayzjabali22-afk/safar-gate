
'use client';

import { useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, ArrowRight, UserPlus, ShieldCheck, Phone } from 'lucide-react';
import { useLogin } from '@/hooks/use-login';

/**
 * @file src/app/login/login-client.tsx
 * @description UNIFIED LOGIN INTERFACE [STERILIZED CMD-342]
 * Single-Page Auth Gateway. No spaghetti redirects.
 */
export default function LoginPhone() {
  const router = useRouter();
  const searchParams = useSearchParams();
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
      setFormData((prev) => ({ ...prev, role: role as any }));
    } else {
      router.replace('/');
    }
  }, [searchParams, setFormData, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-background" dir="rtl">
      <div className="w-full max-w-md space-y-8 animate-in fade-in duration-500">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-primary">سفريات</h2>
          <p className="text-muted-foreground mt-2">بوابة الدخول الموحدة</p>
        </div>

        <div className="bg-card p-6 rounded-2xl border shadow-xl relative overflow-hidden">
          <div className="absolute top-0 left-0 h-1 bg-primary/20 w-full">
            <div className="h-full bg-primary transition-all duration-500" style={{ width: step === 'phone' ? '33%' : step === 'name' ? '66%' : '100%' }} />
          </div>

          {step === 'phone' && (
            <div className="space-y-6 pt-2">
              <div className="space-y-2">
                <Label className="flex items-center gap-2"><Phone className="h-4 w-4" /> رقم الهاتف</Label>
                <Input
                  type="tel"
                  placeholder="07xxxxxxxx"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="text-left font-mono h-12"
                  disabled={loading}
                />
              </div>
              <Button className="w-full h-12 font-bold" onClick={handleCheckPhone} disabled={loading || formData.phone.length < 9}>
                {loading ? <Loader2 className="animate-spin" /> : 'التالي'}
              </Button>
            </div>
          )}

          {step === 'name' && (
            <div className="space-y-6 pt-2 animate-in slide-in-from-left-4">
              <div className="space-y-2">
                <Label>الاسم الكامل</Label>
                <Input
                  placeholder="الاسم كما في الهوية"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  className="h-12"
                  disabled={loading}
                />
              </div>
              <div className="flex items-start gap-2 bg-muted/30 p-3 rounded-lg border">
                <Checkbox id="agreed" checked={formData.agreed} onCheckedChange={(v) => setFormData({...formData, agreed: !!v})} />
                <label htmlFor="agreed" className="text-xs cursor-pointer select-none">أوافق على شروط الخدمة لـ "سفريات"</label>
              </div>
              <Button className="w-full h-12 font-bold" onClick={handleRegister} disabled={loading || !formData.agreed || formData.firstName.length < 3}>
                إكمال التسجيل
              </Button>
              <Button variant="ghost" className="w-full" onClick={resetToPhoneStep}>تغيير الرقم</Button>
            </div>
          )}

          {step === 'authenticate' && (
            <div className="space-y-6 pt-2 text-center animate-in zoom-in-95">
              <div className="flex flex-col items-center gap-3">
                <ShieldCheck className="h-16 w-16 text-primary" />
                <h3 className="text-xl font-bold">مرحباً بك مجدداً، {returningUser?.firstName}</h3>
              </div>
              <Button className="w-full h-12 font-bold" onClick={handleReturningUserLogin} disabled={loading}>
                {loading ? <Loader2 className="animate-spin" /> : 'تسجيل الدخول السريع'}
              </Button>
              <Button variant="ghost" className="w-full" onClick={resetToPhoneStep}>ليس حسابي؟ تغيير الرقم</Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
