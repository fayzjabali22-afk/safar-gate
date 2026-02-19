
'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { checkUserExistence, registerNewUser } from '@/lib/simple-auth';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirestore } from '@/firebase';
import type { UserProfile } from '@/lib/data';
import { signInAnonymously } from 'firebase/auth';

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
        router.push(formData.role === 'carrier' ? '/carrier' : '/dashboard');
      }
    } catch (e) {
      toast({ variant: "destructive", title: "فشل التسجيل" });
    } finally {
      setLoading(false);
    }
  }, [db, auth, formData, loading, router, toast]);

  const handleReturningUserLogin = useCallback(async () => {
    if (!returningUser?.role || !auth || loading) return;
    
    setLoading(true);
    try {
      if (!auth.currentUser) await signInAnonymously(auth);
      router.push(returningUser.role === 'carrier' ? '/carrier' : '/dashboard');
    } catch (e) {
      toast({ variant: "destructive", title: "فشل الدخول" });
      setLoading(false);
    }
  }, [returningUser, auth, loading, router, toast]);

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
