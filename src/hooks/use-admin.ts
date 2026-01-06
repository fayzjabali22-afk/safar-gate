'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUserProfile } from './use-user-profile';

export function useAdmin() {
  const { profile, isLoading, user } = useUserProfile();
  const router = useRouter();

  useEffect(() => {
    // This hook will now only be responsible for redirecting if conditions change *after* the initial render.
    // The initial guard is handled by rendering a loading/unauthorized state directly in the layout.
    if (!isLoading) {
      if (!user) {
        router.replace('/admin/login');
      } else if (profile && !(profile.role === 'admin' || profile.role === 'owner')) {
        router.replace('/dashboard');
      }
    }
  }, [profile, isLoading, user, router]);


  // Return the state for the consuming component to decide what to render.
  return { 
    isLoading: isLoading,
    isAdmin: profile?.role === 'admin' || profile?.role === 'owner'
  };
}
