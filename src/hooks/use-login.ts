
'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { checkUserExistence, registerNewUser } from '@/lib/simple-auth';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirestore, useUser } from '@/firebase';
import type { UserProfile } from '@/lib/data';
import { signInAnonymously } from 'firebase/auth';
import { useUserProfile } from '@/hooks/use-user-profile';

/**
 * @hook useLogin
 * @description IDENTITY ENGINE [STERILIZED CMD-402]
 * Pure Logic Brain for multi-step authentication. 
 * Protocol 88: Anti-Click stacking enforced.
 */
export function useLogin() {
  const { toast } = useToast();
  const auth = useAuth();
  const db = useFirestore();

  const [step, setStep] = useState<'phone' | 'name' | 'authenticate'>('phone');
  const [loading, setLoading] = useState(false);
  const [returningUser, setReturningUser] = useState<Partial<UserProfile> | null>(null);

  const [formData, setFormData] = useState({
    phone: '',
    firstName: '',
    role: 'traveler' as 'carrier' | 'traveler',
    agreed: false,
  });

  const handleCheckPhone = useCallback(async () => {
    if (!formData.phone || formData.phone.length < 9 || !db || loading) return;

    setLoading(true);
    try {
      const checkResult = await checkUserExistence(db, formData.phone);
      if (checkResult.exists && checkResult.data) {
        setReturningUser(checkResult.data as UserProfile);
        setStep('authenticate');
      } else {
        setStep('name');
      }
    } catch (error) {
      toast({ variant: "destructive", title: "فشل التحقق من الهوية" });
    } finally {
      setLoading(false);
    }
  }, [db, formData.phone, loading, toast]);

  const handleRegister = useCallback(async () => {
    if (!db || !auth || !formData.agreed || formData.firstName.length < 3 || loading) return;
    
    setLoading(true);
    try {
      const result = await registerNewUser(db, auth, formData.phone, formData.firstName, formData.role);
      if (result.success) {
        toast({ title: "أهلاً بك في سفريات", description: "تم إنشاء حسابك بنجاح." });
        return true;
      }
      return false;
    } catch (e) {
      toast({ variant: "destructive", title: "فشل التسجيل" });
      return false;
    } finally {
      setLoading(false);
    }
  }, [db, auth, formData, loading, toast]);

  const handleReturningUserLogin = useCallback(async () => {
    if (!returningUser?.role || !auth || loading) return;
    
    setLoading(true);
    try {
      if (!auth.currentUser) await signInAnonymously(auth);
    } catch (e) {
      toast({ variant: "destructive", title: "فشل الدخول" });
      setLoading(false);
    }
  }, [returningUser, auth, loading, toast]);

  return {
    step,
    loading,
    returningUser,
    formData,
    setFormData,
    handleCheckPhone,
    handleRegister,
    handleReturningUserLogin,
    resetToPhoneStep: () => { setStep('phone'); setReturningUser(null); },
  };
}

/**
 * @hook useSovereignRoleGuard
 * @description [SC-402-STERILE] SOVEREIGN ROLE GUARD
 * Enforces role-based navigation using Atomic Cache-First strategy.
 * Protocol 13: Silent Redirect. Protocol 88: Resource Protection.
 */
export function useSovereignRoleGuard() {
  const { user } = useUser();
  const { profile, loading } = useUserProfile(user?.uid);
  const router = useRouter();

  useEffect(() => {
    if (!user) return;

    const storageKey = `safar_role_${user.uid}`;
    const cachedRole = sessionStorage.getItem(storageKey);
    
    // Logic: Cache-First. If cached, use it immediately. Otherwise wait for Firestore.
    const role = cachedRole || (loading ? null : profile?.role);

    if (role) {
      // Sync cache if new data arrived
      if (!cachedRole && profile?.role) {
        sessionStorage.setItem(storageKey, profile.role);
      }

      // Sovereign Route Map (Protocol 16: Centralized Logic)
      const ROUTES: Record<string, string> = {
        'carrier': '/carrier',
        'traveler': '/dashboard',
        'admin': '/admin',
        'owner': '/admin'
      };

      const target = ROUTES[role as string];
      if (target) {
        router.replace(target);
      }
    }
  }, [user, profile, loading, router]);
}
