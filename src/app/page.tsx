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
    // التوجيه يحدث فقط إذا كان البروفايل موجوداً بالفعل في السيرفر
    if (!isLoading && user && profile) {
      setIsRedirecting(true);
      // SOVEREIGN FIX: Added admin/owner role check for correct redirection.
      if (profile.role === 'admin' || profile.role === 'owner') {
        router.replace('/admin');
      } else if (profile.role === 'carrier') {
        router.replace('/carrier');
      } else {
        router.replace('/dashboard');
      }
    }
  }, [user, profile, isLoading, router]);

  // نظهر شاشة الانتظار فقط إذا كنا في طور التحويل الفعلي ومقيّدين بوجود بروفايل حقيقي
  if ((isLoading && user && profile) || isRedirecting) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-background text-center" dir="rtl">
        <div className="flex flex-col items-center gap-6 animate-pulse">
          <Ship className="h-20 w-20 text-primary/80" />
          <p className="font-bold text-xl text-muted-foreground">جاري تأمين البوابة...</p>
        </div>
      </div>
    );
  }

  // إذا لم يكن هناك مستخدم، أو إذا كان المستخدم محذوفاً (Profile is null)
  // نعرض الشاشة الرئيسية فوراً
  return <LandingScreen />;
}
