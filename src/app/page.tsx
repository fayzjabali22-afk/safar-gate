'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUserProfile } from '@/hooks/use-user-profile'; // أو useAuth حسب هيكلك
import { Ship, Loader2 } from 'lucide-react';
import LandingScreen from '@/components/landing-screen';

export default function HomePage() {
  const router = useRouter();
  // نستخدم الهوك الموحد لضمان قراءة البروفايل والدور
  const { user, profile, isLoading } = useUserProfile();

  useEffect(() => {
    // ننتظر انتهاء التحميل
    if (!isLoading) {
      // إذا وجدنا مستخدم وبروفايل مكتمل -> توجيه فوري
      if (user && profile) {
        if (profile.role === 'carrier') {
          router.replace('/carrier');
        } else if (profile.role === 'admin' || profile.role === 'owner') {
          router.replace('/admin');
        } else {
          // المسافر يذهب للوحة التحكم (السوق)
          router.replace('/dashboard');
        }
      }
      // إذا لم يوجد مستخدم -> لا نفعل شيئاً هنا، سنعرض LandingScreen في الـ return
    }
  }, [user, profile, isLoading, router]);

  // 1. حالة التحميل: شاشة انتظار أنيقة
  if (isLoading) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-background text-center" dir="rtl">
        <div className="flex flex-col items-center gap-6 animate-pulse">
          {/* أيقونة تعبيرية */}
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

  // 2. حالة المستخدم المسجل (احتياط):
  // نظرياً الـ useEffect سيقوم بالتوجيه، لكن نعرض التحميل لمنع الوميض
  if (user && profile) {
     return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
         <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
     );
  }

  // 3. حالة الزائر الجديد: عرض الشاشة الرئيسية المفقودة
  return <LandingScreen />;
}
