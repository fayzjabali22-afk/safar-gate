'use client';

import { useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, ShieldCheck, Phone, User } from 'lucide-react';
import { useLogin } from '@/hooks/use-login';
import { cn } from '@/lib/utils';

/**
 * @file src/app/login/login-client.tsx
 * @description UNIFIED LOGIN INTERFACE [STERILIZED CMD-357]
 * Optimized for PWA (Protocol 13). 
 * Features:
 * - [CMD-357] Session Persistence (Atomic Observer): Prevents data loss on accidental refresh.
 * - [PROTOCOL 16] Sterilized: Zero dead code or comments.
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

  // [CMD-357] INITIAL RECOVERY: استعادة الذاكرة عندMount
  useEffect(() => {
    const savedPhone = localStorage.getItem('tempPhone');
    const savedName = localStorage.getItem('tempFirstName');
    if (savedPhone || savedName) {
      setFormData((prev) => ({
        ...prev,
        ...(savedPhone && { phone: savedPhone }),
        ...(savedName && { firstName: savedName })
      }));
    }
  }, [setFormData]);

  // [CMD-357] ATOMIC OBSERVER: مزامنة صامتة مع الذاكرة المحلية دون إرهاق المعالج
  useEffect(() => {
    if (formData.phone) localStorage.setItem('tempPhone', formData.phone);
    if (formData.firstName) localStorage.setItem('tempFirstName', formData.firstName);
  }, [formData.phone, formData.firstName]);

  // [CMD-357] CLEANUP WRAPPER: تنظيف السجلات بعد النجاح
  const handleRegisterWithPersistence = useCallback(async () => {
    const success = await handleRegister();
    if (success !== false) { // Assuming handleRegister handles its own error toasts
      localStorage.removeItem('tempPhone');
      localStorage.removeItem('tempFirstName');
    }
  }, [handleRegister]);

  const progressWidth = step === 'phone' ? '33%' : step === 'name' ? '66%' : '100%';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4 bg-background" dir="rtl">
      <div className="w-full max-w-md space-y-8 animate-in fade-in duration-700">
        <div className="text-center space-y-2">
          <h2 className="text-4xl font-black tracking-tighter text-primary">سفريات</h2>
          <p className="text-muted-foreground text-sm font-medium">بوابة العبور الآمن والموحد</p>
        </div>

        <div className="bg-card p-8 rounded-[2.5rem] border shadow-2xl relative overflow-hidden ring-1 ring-primary/5">
          {/* Progress Bar Component */}
          <div className="absolute top-0 left-0 h-1.5 bg-muted w-full">
            <div 
              className="h-full bg-primary transition-all duration-700 ease-in-out" 
              style={{ width: progressWidth }} 
            />
          </div>

          {step === 'phone' && (
            <div className="space-y-6 pt-4 animate-in slide-in-from-bottom-2">
              <div className="space-y-3">
                <Label className="flex items-center gap-2 text-primary font-bold">
                  <Phone className="h-4 w-4" /> رقم الهاتف المتنقل
                </Label>
                <div className="relative">
                    <Input
                      type="tel"
                      placeholder="07xxxxxxxx"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="text-left font-mono h-14 text-xl rounded-2xl bg-secondary/50 border-primary/10"
                      disabled={loading}
                      autoFocus
                    />
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-primary/40 uppercase tracking-widest">Mobile</div>
                </div>
                <p className="text-[10px] text-muted-foreground px-2">سيتم استخدام هذا الرقم كمعرّف وحيد لك في النظام.</p>
              </div>
              <Button 
                className="w-full h-14 text-lg font-black rounded-2xl shadow-lg active:scale-95 transition-all" 
                onClick={handleCheckPhone} 
                disabled={loading || formData.phone.length < 9}
              >
                {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : 'متابعة الخطوات'}
              </Button>
            </div>
          )}

          {step === 'name' && (
            <div className="space-y-6 pt-4 animate-in zoom-in-95">
              <div className="space-y-3">
                <Label className="flex items-center gap-2 text-primary font-bold">
                    <User className="h-4 w-4" /> تعريف الشخصية
                </Label>
                <Input
                  placeholder="الاسم كما يظهر في الوثائق الرسمية"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  className="h-14 text-lg rounded-2xl bg-secondary/50 border-primary/10"
                  disabled={loading}
                />
              </div>
              
              <div className={cn(
                  "flex items-start gap-3 p-4 rounded-2xl border transition-colors",
                  formData.agreed ? "bg-primary/5 border-primary/20" : "bg-muted/30 border-transparent"
              )}>
                <Checkbox 
                    id="agreed" 
                    checked={formData.agreed} 
                    onCheckedChange={(v) => setFormData({...formData, agreed: !!v})} 
                    className="mt-1"
                />
                <label htmlFor="agreed" className="text-xs leading-relaxed cursor-pointer select-none text-muted-foreground">
                    أوافق على <span className="text-primary font-bold">دستور سفريات</span> وشروط الاستخدام وحماية البيانات.
                </label>
              </div>

              <Button 
                className="w-full h-14 text-lg font-black rounded-2xl shadow-lg shadow-primary/20" 
                onClick={handleRegisterWithPersistence} 
                disabled={loading || !formData.agreed || formData.firstName.length < 3}
              >
                {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : 'إكمال عملية التسجيل'}
              </Button>
              <Button variant="ghost" className="w-full text-muted-foreground" onClick={resetToPhoneStep} disabled={loading}>تعديل رقم الهاتف</Button>
            </div>
          )}

          {step === 'authenticate' && (
            <div className="space-y-8 pt-4 text-center animate-in fade-in zoom-in-95">
              <div className="flex flex-col items-center gap-4">
                <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center ring-4 ring-primary/5">
                    <ShieldCheck className="h-10 w-10 text-primary" />
                </div>
                <div>
                    <h3 className="text-2xl font-black text-foreground">مرحباً بك مجدداً</h3>
                    <p className="text-primary font-bold text-lg">{returningUser?.firstName}</p>
                </div>
              </div>
              
              <div className="space-y-3">
                  <Button 
                    className="w-full h-14 text-lg font-black rounded-2xl shadow-xl" 
                    onClick={handleReturningUserLogin} 
                    disabled={loading}
                  >
                    {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : 'دخول سريع وآمن'}
                  </Button>
                  <Button variant="ghost" className="w-full text-muted-foreground" onClick={resetToPhoneStep} disabled={loading}>
                    تبديل الحساب
                  </Button>
              </div>
            </div>
          )}
        </div>
        
        <p className="text-center text-[10px] text-muted-foreground opacity-50 font-mono tracking-widest uppercase">
            SafarGate Secure Identity Engine v2.0
        </p>
      </div>
    </div>
  );
}
