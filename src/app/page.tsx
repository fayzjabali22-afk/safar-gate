'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Ship } from 'lucide-react';
import LandingScreen from '@/components/landing-screen';

export default function HomePage() {
  const router = useRouter();
  const { profile, user, isLoading } = useUserProfile();

  useEffect(() => {
    // Wait until the loading is false before we do any checks
    if (!isLoading) {
      // If a user exists, redirect them based on their role
      if (user && profile) {
        if (profile.role === 'carrier') {
          router.replace('/carrier');
        } else if (profile.role === 'admin' || profile.role === 'owner') {
          router.replace('/admin');
        } else {
          router.replace('/dashboard');
        }
      }
      // If there's no user and loading is done, the LandingScreen will be shown.
    }
  }, [user, profile, isLoading, router]);

  // While loading, show the spinner.
  if (isLoading) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-background text-center" dir="rtl">
        <div className="flex flex-col items-center gap-4">
          <Ship className="h-16 w-16 animate-pulse text-primary" />
          <p className="font-bold text-lg text-muted-foreground">جاري تحميل البوابة...</p>
        </div>
      </div>
    );
  }

  // If not loading and there's no user, show the role selection/landing screen.
  // The useEffect above handles the redirect for logged-in users, so this will only
  // be reached by non-logged-in users after the initial load.
  if (!user) {
    return <LandingScreen />;
  }
  
  // As a fallback during the very brief moment between the hook finishing loading and the redirect effect firing,
  // continue showing the loader to prevent a flash of the landing page for logged-in users.
  return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-background text-center" dir="rtl">
        <div className="flex flex-col items-center gap-4">
          <Ship className="h-16 w-16 animate-pulse text-primary" />
          <p className="font-bold text-lg text-muted-foreground">جاري تحميل البوابة...</p>
        </div>
      </div>
    );
}
