'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Ship, Loader2 } from 'lucide-react';
import LandingScreen from '@/components/landing-screen';

export default function HomePage() {
  const router = useRouter();
  
  // نستخدم الهوك لجلب حالة المستخدم
  const { user, profile, isLoading } = useUserProfile();
  
  // حالة محلية للتأكد من عدم الوميض
  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    // 1. إذا انتهى التحميل ووجدنا مستخدم وبروفايل -> نوجّهه
    if (!isLoading && user && profile) {
      setIsRedirecting(true);
      if (profile.role === 'carrier') {
        router.replace('/carrier');
      } else if (profile.role === 'admin') {
        router.replace('/admin');
      } else {
        router.replace('/dashboard');
      }
    }
  }, [user, profile, isLoading, router]);

  // 2. حالة التحميل الحقيقي أو التوجيه: نعرض شاشة الانتظار
  // نلاحظ: إذا لم يكن هناك (user) فلن ندخل هذا الشرط، وسنذهب مباشرة للـ return الأخير
  if (isLoading || isRedirecting) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-background text-center" dir="rtl">
        <div className="flex flex-col items-center gap-6 animate-pulse">
          <div className="relative">
            <Ship className="h-20 w-20 text-primary/80" />
            <Loader2 className="absolute -bottom-2 -right-2 h-8 w-8 animate-spin text-amber-500" />
          </div>
          <p className="font-bold text-xl text-muted-foreground tracking-wide">
            جاري تأمين البوابة...
          </p>
        </div>
      </div>
    );
  }

  // 3. إذا انتهى التحميل ولا يوجد مستخدم (Guest) -> اعرض الشاشة الرئيسية فوراً
  return <LandingScreen />;
}
