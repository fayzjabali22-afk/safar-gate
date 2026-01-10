'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Loader2, Ship } from 'lucide-react';
import LandingScreen from '@/components/landing-screen';

export default function HomePage() {
  const router = useRouter();
  const { user, isLoading } = useUserProfile();

  useEffect(() => {
    if (!isLoading && user) {
      if (user.email === 'dev@safar.com') {
        router.replace('/dev-switch');
      } else if (user.email) { // Ensure user object is fully loaded
          const role = (user as any).role; // This relies on profile being loaded via useUserProfile
          if (role === 'carrier') {
            router.replace('/carrier');
          } else {
            router.replace('/dashboard');
          }
      }
    }
  }, [user, isLoading, router]);

  // If we are checking auth or user is logged in, show a loading screen
  // before the redirect happens to prevent flashing the landing screen.
  if (isLoading || user) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-background text-center" dir="rtl">
        <div className="flex flex-col items-center gap-4">
          <Ship className="h-16 w-16 animate-pulse text-primary" />
          <p className="font-bold text-lg text-muted-foreground">جاري تحميل البوابة...</p>
        </div>
      </div>
    );
  }

  // If not loading and no user, show the role selection screen.
  return <LandingScreen />;
}
