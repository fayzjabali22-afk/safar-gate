
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { checkUserExistence, registerNewUser } from '@/lib/simple-auth';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirestore } from '@/firebase';
import type { UserProfile } from '@/lib/data';
import { signInAnonymously } from 'firebase/auth';

/**
 * @hook useLogin
 * @description SOVEREIGN LOGIN ENGINE [STERILIZED CMD-339]
 * Manages the multi-step login flow: Phone -> Name/Register -> Authenticate.
 * Enforces SPA-like behavior to prevent 404 errors from ghost redirects.
 */
export function useLogin() {
  const router = useRouter();
  const { toast } = useToast();
  const auth = useAuth();
  const db = useFirestore();

  // Internal state engine instead of external routing
  const [step, setStep] = useState<'phone' | 'name' | 'authenticate'>('phone');
  const [loading, setLoading] = useState(false);
  const [returningUser, setReturningUser] = useState<Partial<UserProfile> | null>(null);

  const [formData, setFormData] = useState({
    phone: '',
    firstName: '',
    role: 'carrier' as 'carrier' | 'traveler',
    agreed: false,
  });

  const handleCheckPhone = async (): Promise<boolean> => {
    if (!formData.phone || formData.phone.length < 9 || !db) {
      return false;
    }

    setLoading(true);
    try {
      // Protocol 88: Single Read Operation to check identity
      const checkResult = await checkUserExistence(db, formData.phone);

      if (checkResult.exists && checkResult.data) {
        setReturningUser(checkResult.data as UserProfile);
        toast({ 
          title: "أهلاً بعودتك", 
          description: `مرحباً ${checkResult.data.firstName || 'مستخدم'}`
        });
        setStep('authenticate'); // Switch to returning user step locally
      } else {
        setStep('name'); // Switch to registration step locally
      }
      return true;
    } catch (error) {
      console.error("Identity Check Failure:", error);
      toast({ variant: "destructive", title: "فشل التحقق من الهوية" });
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!formData.agreed) {
      toast({ variant: "destructive", title: "يجب الموافقة على الشروط" });
      return;
    }
    if (!db || !auth) return;
    setLoading(true);

    try {
      const result = await registerNewUser(db, auth, formData.phone, formData.firstName, formData.role);
      if (result.success) {
        toast({ title: "تم التسجيل بنجاح ✅", description: "جاري توجيهك للوحة التحكم..." });
        // Redirect only to confirmed routes
        router.push(formData.role === 'carrier' ? '/carrier' : '/dashboard');
      } else {
        throw new Error("Registration failed");
      }
    } catch (e) {
      toast({ variant: "destructive", title: "فشل التسجيل", description: "تأكد من البيانات وحاول مرة أخرى." });
    } finally {
      setLoading(false);
    }
  };

  const handleReturningUserLogin = async () => {
    if (!returningUser?.role || !auth) return;
    setLoading(true);
    try {
      if (!auth.currentUser) {
        await signInAnonymously(auth);
      }
      toast({ 
        title: "تم تسجيل الدخول", 
        description: `أهلاً بعودتك ${returningUser.firstName || 'مستخدم'}`
      });
      // Redirect to confirmed paths only
      router.push(returningUser.role === 'carrier' ? '/carrier' : '/dashboard');
    } catch (e) {
      toast({ variant: "destructive", title: "فشل الدخول" });
      setLoading(false);
    }
  };

  const resetToPhoneStep = () => {
    setStep('phone');
    setReturningUser(null);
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
