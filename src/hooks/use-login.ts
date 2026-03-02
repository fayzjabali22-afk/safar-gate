'use client';

import { useState, useEffect } from 'react';
import { useRouter } from '@/i18n/routing';
import { checkUserExistence, registerNewUser } from '@/lib/simple-auth';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirestore } from '@/firebase';
import type { UserProfile } from '@/lib/data';
import { signInAnonymously } from 'firebase/auth';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';

/**
 * @hook useLogin
 * @description THE ARTERIAL-RESILIENT LOGIN ENGINE (Audit SC-535 - TRUTH SYNC)
 * Ensures returning users land exactly where the Sovereign Pulse Engine expects them.
 */
export function useLogin() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const auth = useAuth();
  const db = useFirestore();
  const t = useTranslations();

  const [step, setStep] = useState<'phone' | 'name' | 'authenticate'>('phone');
  const [loading, setLoading] = useState(false);
  const [returningUser, setReturningUser] = useState<Partial<UserProfile> | null>(null);
  
  const returnPath = searchParams.get('returnTo');

  const [formData, setFormData] = useState({
    phone: '',
    firstName: '',
    role: (searchParams.get('role') as 'carrier' | 'traveler') || 'traveler',
    agreed: false,
  });

  useEffect(() => {
    const role = searchParams.get('role');
    if (role === 'carrier' || role === 'traveler') {
      setFormData(prev => ({ ...prev, role }));
    }
  }, [searchParams]);

  const handleCheckPhone = async () => {
    if (!formData.phone || formData.phone.length < 9 || !db) {
      toast({ 
        variant: "destructive", 
        title: t('common.error'), 
        description: t('errors.invalidPhone') 
      });
      return { success: false, isReturningUser: false };
    }

    setLoading(true);
    
    try {
      const checkResult = await checkUserExistence(db, formData.phone);
      setLoading(false);

      if (checkResult.exists && checkResult.data) {
        setReturningUser(checkResult.data as UserProfile);
        setStep('authenticate');
        return { success: true, isReturningUser: true };
      } else {
        setStep('name');
        return { success: true, isReturningUser: false };
      }
    } catch (error) {
      console.error('Check Error:', error);
      setLoading(false);
      toast({ 
        variant: "destructive", 
        title: t('common.error'), 
        description: t('errors.serverError') 
      });
      return { success: false, isReturningUser: false };
    }
  };

  const handleRegister = async () => {
    if (!formData.agreed) {
      toast({ variant: "destructive", title: t('common.error'), description: t('errors.required') });
      return;
    }
    if (!db || !auth) {
      toast({ variant: "destructive", title: t('common.error'), description: t('errors.networkError') });
      return;
    }
    
    setLoading(true);

    try {
      const result = await registerNewUser(db, auth, formData.phone, formData.firstName, formData.role);
      if (result.success) {
        const destination = returnPath || (formData.role === 'carrier' ? '/carrier' : '/dashboard');
        router.push(destination);
      } else {
        toast({ variant: "destructive", title: t('common.error'), description: t('errors.signupFailed') });
        setLoading(false);
      }
    } catch (error) {
      console.error('Registration Error:', error);
      toast({ variant: "destructive", title: t('common.error'), description: t('errors.signupFailed') });
      setLoading(false);
    }
  };

  const handleReturningUserLogin = async () => {
    if (!returningUser?.role || !auth || !db) return;
    setLoading(true);
    
    try {
      let uid = auth.currentUser?.uid;
      if (!auth.currentUser) {
        const result = await signInAnonymously(auth);
        uid = result.user.uid;
      }

      if (returningUser.role === 'carrier') {
        router.push('/carrier');
        return;
      }

      // [SC-535] TRUTH SYNC: Match engagement criteria used in Pulse Engine
      const checkUid = uid || (returningUser as any).id || (returningUser as any).uid;
      if (checkUid) {
        const bookingsQuery = query(
          collection(db, 'bookings'),
          where('userId', '==', checkUid),
          where('status', 'in', ['Pending-Payment', 'Pending-Carrier-Confirmation', 'Confirmed'])
        );

        const intentsQuery = query(
          collection(db, 'trips'),
          where('userId', '==', checkUid),
          where('status', '==', 'Awaiting-Offers')
        );

        const [bookingsSnap, intentsSnap] = await Promise.all([
          getDocs(bookingsQuery),
          getDocs(intentsQuery)
        ]);

        if (!bookingsSnap.empty || !intentsSnap.empty) {
          router.push('/history');
          return;
        }
      }

      router.push(returnPath || '/dashboard');

    } catch (error) {
      console.error('Login Error:', error);
      toast({ variant: "destructive", title: t('common.error'), description: t('errors.loginFailed') });
      setLoading(false);
    }
  };

  const resetToPhoneStep = () => {
    setStep('phone');
    setReturningUser(null);
    setFormData(prev => ({
      ...prev,
      phone: '',
      firstName: '',
      agreed: false,
    }));
  };

  return {
    step,
    loading,
    returningUser,
    formData,
    setFormData,
    handleCheckPhone,
    handleRegister,
    handleReturningUserLogin,
    resetToPhoneStep,
  };
}
