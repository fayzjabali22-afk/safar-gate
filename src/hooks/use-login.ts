
'use client';

import { useState } from 'react';
import { useRouter } from '@/i18n/routing';
import { checkUserExistence, registerNewUser } from '@/lib/simple-auth';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirestore } from '@/firebase';
import type { UserProfile } from '@/lib/data';
import { signInAnonymously } from 'firebase/auth';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import { useTranslations } from 'next-intl';

/**
 * @hook useLogin
 * @description THE DICTIONARY-ENFORCED LOGIN HOOK (Audit SC-497)
 */
export function useLogin() {
  const router = useRouter();
  const { toast } = useToast();
  const auth = useAuth();
  const db = useFirestore();
  const t = useTranslations();

  const [step, setStep] = useState<'phone' | 'name' | 'authenticate'>('phone');
  const [loading, setLoading] = useState(false);
  const [returningUser, setReturningUser] = useState<Partial<UserProfile> | null>(null);
  
  const [formData, setFormData] = useState({
    phone: '',
    firstName: '',
    role: 'carrier' as 'carrier' | 'traveler',
    agreed: false,
  });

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
        // Welcome message is fine as custom string if it includes dynamic data, 
        // but we'll use keys where possible.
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
      toast({ 
        variant: "destructive", 
        title: t('common.error'),
        description: t('errors.required') // Or a more specific agreement error if added
      });
      return;
    }
    if (!db || !auth) {
      toast({ 
        variant: "destructive", 
        title: t('common.error'),
        description: t('errors.networkError')
      });
      return;
    }
    
    setLoading(true);

    try {
      const result = await registerNewUser(db, auth, formData.phone, formData.firstName, formData.role);
      if (result.success) {
        router.push(formData.role === 'carrier' ? '/carrier' : '/dashboard');
      } else {
        toast({ 
          variant: "destructive", 
          title: t('common.error'),
          description: t('errors.signupFailed')
        });
        setLoading(false);
      }
    } catch (error) {
      console.error('Registration Error:', error);
      toast({ 
        variant: "destructive", 
        title: t('common.error'),
        description: t('errors.signupFailed')
      });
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

      const docId = (returningUser as any).id;
      if (docId && uid && docId !== uid) {
        try {
          await updateDoc(doc(db, 'users', docId), { uid: uid });
          const { setDoc, getDoc } = await import('firebase/firestore');
          const oldDoc = await getDoc(doc(db, 'users', docId));
          if (oldDoc.exists()) {
            await setDoc(doc(db, 'users', uid), {
              ...oldDoc.data(),
              uid: uid,
            });
          }
        } catch (e) {
          console.error('UID Update Error:', e);
        }
      }

      if (returningUser.role === 'carrier') {
        router.push('/carrier');
        return;
      }

      const checkUid = uid || docId;
      if (checkUid) {
        const bookingsSnap = await getDocs(query(
          collection(db, 'bookings'),
          where('userId', '==', checkUid),
          where('status', 'in', ['Pending-Payment', 'Pending-Carrier-Confirmation', 'Confirmed'])
        ));

        const requestsSnap = await getDocs(query(
          collection(db, 'trips'),
          where('userId', '==', checkUid),
          where('status', '==', 'Awaiting-Offers')
        ));

        if (!bookingsSnap.empty || !requestsSnap.empty) {
          router.push('/history');
          return;
        }
      }

      router.push('/dashboard');

    } catch (error) {
      console.error('Login Error:', error);
      toast({ 
        variant: "destructive", 
        title: t('common.error'),
        description: t('errors.loginFailed')
      });
      setLoading(false);
    }
  };

  const resetToPhoneStep = () => {
    setStep('phone');
    setReturningUser(null);
    setFormData({
      phone: '',
      firstName: '',
      role: formData.role,
      agreed: false,
    });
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
