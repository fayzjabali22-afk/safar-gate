'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';

import { useLogin } from '@/hooks/use-login';

export default function LoginPhone() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [roleFromUrl, setRoleFromUrl] = useState<string | null>(null);

  const {
    loading,
    formData,
    setFormData,
    handleCheckPhone,
  } = useLogin();

  // ✅ جلب الـ role من الـ URL
  useEffect(() => {
    const role = searchParams.get('role');

    if (role === 'carrier' || role === 'traveler') {
      setRoleFromUrl(role);
      setFormData((prev) => ({ ...prev, role }));
    } else {
      router.replace('/');
    }
  }, [searchParams, setFormData, router]);

  // ⚠️ لحد ما نعرف الـ role
  if (!roleFromUrl) return null;

  // ✅ وظيفة زر التالي مع التوجيه للصفحة الجديدة
 const handleNext = async () => {
  const ok = await handleCheckPhone();
  if (ok) {
    // التوجيه للصفحة الجديدة اللي فيها STEP 2 و STEP 3
    router.push(`/login-client?role=${formData.role}`);
  }
};

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center p-4 bg-background"
      dir="rtl"
    >
      <div className="w-full max-w-md space-y-8">
        {/* Header */}
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight">
            نظام سفريات
          </h2>
          <p className="text-muted-foreground mt-2">
            بوابة الدخول الموحدة
          </p>
        </div>

        <div className="space-y-6 bg-card p-6 rounded-xl border shadow-sm">
          {/* STEP 1 — PHONE */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>رقم الهاتف</Label>
              <Input
                type="tel"
                placeholder="079xxxxxxx"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                className="text-left ltr"
                disabled={loading}
              />
            </div>

            <div className="flex gap-2">
              {/* زر التالي */}
              <Button
                className="w-2/3"
                onClick={handleNext}
                disabled={loading || formData.phone.length < 9}
              >
                {loading ? <Loader2 className="animate-spin" /> : 'التالي'}
              </Button>

              {/* زر العودة */}
              <Button
                variant="outline"
                className="w-1/3"
                onClick={() => router.push('/')}
                disabled={loading}
              >
                عودة
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
