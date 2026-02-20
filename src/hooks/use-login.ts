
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
 * @description SOVEREIGN LOGIN ENGINE [STERILIZED CMD-351]
 * Pure Logic Brain for multi-step authentication. 
 * Separates Identity Logic from UI State.
 * Protocol 88: Anti-Click stacking enforced.
 */
export function useLogin() {
  const router = useRouter();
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
        // Redirection will be handled by the Role Guard
      }
    } catch (e) {
      toast({ variant: "destructive", title: "فشل التسجيل" });
    } finally {
      setLoading(false);
    }
  }, [db, auth, formData, loading, toast]);

  const handleReturningUserLogin = useCallback(async () => {
    if (!returningUser?.role || !auth || loading) return;
    
    setLoading(true);
    try {
      if (!auth.currentUser) await signInAnonymously(auth);
      // Redirection will be handled by the Role Guard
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
 * @description [SC-402] SOVEREIGN ROLE GUARD
 * Enforces role-based navigation using Cache-First strategy.
 * Protocol 88: Resource protection. Protocol 13: Anti-CLS.
 */
export function useSovereignRoleGuard() {
  const { user } = useUser();
  const { profile, loading } = useUserProfile(user?.uid);
  const router = useRouter();

  useEffect(() => {
    if (loading || !user) return;

    const enforceRoleGuard = async () => {
      // 1. Cache-First Check (Protocol 88)
      const storageKey = `safar_role_${user.uid}`;
      const cachedRole = sessionStorage.getItem(storageKey);
      const role = cachedRole || profile?.role;

      if (role) {
        // Update cache if new data arrived from Firestore
        if (!cachedRole && profile?.role) {
          sessionStorage.setItem(storageKey, profile.role);
        }

        // 2. Sovereign Redirection (Protocol 13 - replace ensures no history pollution)
        if (role === 'carrier') {
          router.replace('/carrier');
        } else if (role === 'traveler') {
          router.replace('/dashboard');
        } else if (role === 'admin' || role === 'owner') {
          router.replace('/admin');
        }
      }
    };

    enforceRoleGuard();
  }, [user, profile, loading, router]);
}
