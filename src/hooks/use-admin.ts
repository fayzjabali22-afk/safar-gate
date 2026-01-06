'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUserProfile } from './use-user-profile';

export function useAdmin() {
  const { profile, isLoading, user } = useUserProfile();
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    // 1. إذا انتهى تحميل المصادقة (Auth)
    if (!isLoading) {
      // أ) إذا لم يكن هناك مستخدم -> طرد إلى بوابة القلعة
      if (!user) {
        router.replace('/admin/login');
        return;
      }
      
      // ب) التحقق من الصلاحيات
      const authorized = profile?.role === 'admin' || profile?.role === 'owner';
      
      if (authorized) {
        setIsAdmin(true);
      } else {
        // إذا لم يكن مديراً -> طرد
        router.replace('/dashboard');
      }
      setIsChecking(false);
    }
  }, [profile, isLoading, user, router]);

  return { 
    // طالما نحن نتحقق، اعتبر الحالة تحميل
    isLoading: isLoading || isChecking, 
    isAdmin 
  };
}
