'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUserProfile } from './use-user-profile';

export function useAdmin() {
  const { profile, isLoading, user } = useUserProfile();
  const router = useRouter();

  // SOVEREIGN FIX: This useEffect now ONLY handles redirection *after* the initial loading is complete.
  // The layout itself is responsible for showing a loading state, preventing race conditions.
  useEffect(() => {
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
