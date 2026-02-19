
'use client';

import { useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, ArrowRight, UserPlus, ShieldCheck, Phone } from 'lucide-react';
import { useLogin } from '@/hooks/use-login';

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
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-primary">سفريات</h2>
          <p className="text-muted-foreground mt-2">تسجيل الدخول إلى حسابك</p>
        </div>

        <div className="bg-card p-6 rounded-2xl border shadow-xl">
          {step === 'phone' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Phone className="h-4 w-4" /> رقم الهاتف
                </Label>
                <Input
                  type="tel"
                  placeholder="07xxxxxxxx"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="text-left font-mono"
                  disabled={loading}
                />
              </div>
              <Button className="w-full h-12 font-bold" onClick={handleCheckPhone} disabled={loading || formData.phone.length < 9}>
                {loading ? <Loader2 className="animate-spin" /> : 'التالي'}
              </Button>
            </div>
          )}

          {step === 'name' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label>الاسم الكامل</Label>
                <Input
                  placeholder="أدخل اسمك كما في الهوية"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  disabled={loading}
                />
              </div>
              <div className="flex items-start gap-2">
                <Checkbox id="agreed" checked={formData.agreed} onCheckedChange={(v) => setFormData({...formData, agreed: !!v})} />
                <label htmlFor="agreed" className="text-xs">أوافق على شروط الخدمة</label>
              </div>
              <Button className="w-full h-12 font-bold" onClick={handleRegister} disabled={loading || !formData.agreed || formData.firstName.length < 3}>
                إكمال التسجيل
              </Button>
              <Button variant="ghost" className="w-full" onClick={resetToPhoneStep}>تغيير الرقم</Button>
            </div>
          )}

          {step === 'authenticate' && (
            <div className="space-y-6 text-center">
              <div className="flex flex-col items-center gap-3">
                <ShieldCheck className="h-12 w-12 text-primary" />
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
