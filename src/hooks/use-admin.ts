'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUserProfile } from '@/hooks/use-user-profile';
import { useUser } from '@/firebase';

export function useAdmin() {
  const { user, isUserLoading } = useUser();
  const { profile, loading: profileLoading } = useUserProfile(user?.uid);
  const router = useRouter();

  const isLoading = isUserLoading || profileLoading;

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.replace('/admin/login');
      } else if (profile && !(profile.role === 'admin' || profile.role === 'owner')) {
        router.replace('/dashboard');
      }
    }
  }, [profile, isLoading, user, router]);


  return { 
    isLoading,
    isAdmin: profile?.role === 'admin' || profile?.role === 'owner',
    user,
    profile
  };
}
