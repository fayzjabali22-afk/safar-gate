'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Ship, Loader2 } from 'lucide-react';
import LandingScreen from '@/components/landing-screen';

export default function HomePage() {
  const router = useRouter();
  const { user, profile, isLoading } = useUserProfile();
  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    if (!isLoading && user && profile) {
      setIsRedirecting(true);
      if (profile.role === 'carrier') {
        router.replace('/carrier');
      } else if (profile.role === 'admin' || profile.role === 'owner') {
        router.replace('/admin');
      } else {
        router.replace('/dashboard');
      }
    }
  }, [user, profile, isLoading, router]);
  
  // الشرط المصحح: اعرض شاشة التحميل فقط أثناء التحقق الأولي أو أثناء إعادة التوجيه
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

  // الخطة البديلة (Fallback): إذا لم يكن هناك تحميل أو توجيه، ولم يكن هناك مستخدم،
  // فهذا يعني أنه زائر جديد. اعرض له شاشة الهبوط.
  if (!user) {
    return <LandingScreen />;
  }

  // في الحالة النادرة التي يوجد فيها مستخدم ولكن لا يوجد ملف شخصي بعد، استمر في التحميل
  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
    </div>
  );
}
