'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Ship, Loader2 } from 'lucide-react';
import LandingScreen from '@/components/landing-screen';

export default function HomePage() {
  const router = useRouter();
  const { user, profile, isLoading } = useUserProfile();

  useEffect(() => {
    // If loading is finished, and we have a user and their profile, redirect them.
    if (!isLoading && user && profile) {
        if (profile.role === 'carrier') {
            router.replace('/carrier');
        } else if (profile.role === 'admin' || profile.role === 'owner') {
            router.replace('/admin');
        } else {
            router.replace('/dashboard');
        }
    }
  }, [user, profile, isLoading, router]);

  // 1. While the `useUserProfile` hook is determining the auth/profile state, show the loading screen.
  if (isLoading) {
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

  // 2. If loading is finished and there's still no user, it's a guest. Show the main landing page.
  if (!user) {
    return <LandingScreen />;
  }

  // 3. Fallback: If for some reason loading is done and we have a user but no profile (or are mid-redirect),
  // show a simple loader to prevent screen flicker. The useEffect will handle the redirect.
  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
    </div>
  );
}
