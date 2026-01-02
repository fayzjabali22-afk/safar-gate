'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUserProfile } from '@/hooks/use-user-profile';
import { AppLayout } from '@/components/app-layout';
import { Loader2 } from 'lucide-react';
import LandingPage from './landing/page';

// This component is now self-contained and acts as the smart entry point.
export default function SmartRedirectPage() {
  const { user, isLoading, profile } = useUserProfile();
  const router = useRouter();

  useEffect(() => {
    // Wait until the loading of user and profile is complete
    if (isLoading) {
      return;
    }

    // User is logged in, proceed with redirection logic.
    if (user) {
        // Special 'dev' user gets a switch.
        if (user.email === 'dev@safar.com') {
          router.replace('/dev-switch');
          return;
        }
        
        // Check for user's role and redirect accordingly
        if (profile?.role === 'carrier') {
          router.replace('/carrier');
        } else {
          // Default to traveler dashboard for any other role or if role is not set
          router.replace('/dashboard');
        }
    }
    // If user is not logged in, the LandingPage component will be rendered.

  }, [user, isLoading, profile, router]);

  // If still loading, show a full-screen spinner.
  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex h-screen w-full items-center justify-center bg-background">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-16 w-16 animate-spin text-primary" />
            <p className="font-bold text-lg text-muted-foreground">جاري التوجيه...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  // If not logged in (and not loading), show the landing page.
  if (!user) {
      return <LandingPage />;
  }

  // If logged in but redirection is not complete yet, show a loader to prevent flicker.
  return (
    <AppLayout>
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-16 w-16 animate-spin text-primary" />
          <p className="font-bold text-lg text-muted-foreground">جاري التوجيه...</p>
        </div>
      </div>
    </AppLayout>
  );
}
