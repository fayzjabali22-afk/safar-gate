"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "@/i18n/routing";
import { checkUserExistence, registerNewUser } from "@/lib/simple-auth";
import { useToast } from "@/hooks/use-toast";
import { useAuth, useFirestore } from "@/firebase";
import type { UserProfile } from "@/lib/data";
import { collection, query, where, getDocs } from "firebase/firestore";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { signInAnonymously, signInWithEmailAndPassword } from "firebase/auth";
import { getErrorMessage } from "@/lib/error-dictionary";

/**
 * @hook useLogin
 * @description THE STERILIZED ARTERIAL LOGIN ENGINE (V2.0 - SCR-046)
 * [PROTOCOL 16]: Logic only, memoized with useCallback.
 * [PROTOCOL 30]: Forced token refresh for Claims.
 */
export function useLogin() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const auth = useAuth();
  const db = useFirestore();
  const t = useTranslations();

  const [loading, setLoading] = useState(false);
  const [returningUser, setReturningUser] = useState<Partial<UserProfile> | null>(null);

  const returnPath = searchParams.get("returnTo");

  const [formData, setFormData] = useState({
    phone: "",
    firstName: "",
    email: "",
    password: "",
    role: (searchParams.get("role") as "carrier" | "traveler") || "traveler",
    agreed: false,
  });

  const handleCheckPhone = useCallback(async () => {
    if (!formData.phone || formData.phone.length < 9 || !db) {
      toast({ variant: "destructive", title: t("common.error"), description: t("errors.invalidPhone") });
      return { success: false, isReturningUser: false };
    }
    setLoading(true);
    try {
      const checkResult = await checkUserExistence(db, formData.phone);
      if (checkResult.exists && checkResult.data) {
        setReturningUser(checkResult.data as UserProfile);
        setLoading(false);
        return { success: true, isReturningUser: true };
      } else {
        setLoading(false);
        return { success: true, isReturningUser: false };
      }
    } catch (error) {
      setLoading(false);
      toast({ variant: "destructive", title: t("common.error"), description: getErrorMessage(error, "Internal Error") });
      return { success: false, isReturningUser: false };
    }
  }, [formData.phone, db, t, toast]);

  const handleRegister = useCallback(async () => {
    if (!formData.agreed || !db || !auth) return;
    setLoading(true);
    try {
      const result = await registerNewUser(
        db,
        auth,
        formData.phone,
        formData.firstName,
        formData.role,
        "JO",
        undefined,
        formData.email,
        formData.password
      );
      if (result.success) {
        if (result.user) await result.user.getIdToken(true);
        window.location.href = returnPath || (formData.role === "carrier" ? "/carrier" : "/dashboard");
      } else {
        toast({ variant: "destructive", title: t("common.error"), description: t("errors.signupFailed") });
        setLoading(false);
      }
    } catch (error) {
      toast({ variant: "destructive", title: t("common.error"), description: getErrorMessage(error, "Signup Failed") });
      setLoading(false);
    }
  }, [formData, db, auth, returnPath, t, toast]);

  const handleReturningUserLogin = useCallback(async () => {
    if (!returningUser?.email || !auth || !db) return;
    setLoading(true);
    try {
      const result = await signInWithEmailAndPassword(auth, returningUser.email, formData.password);
      // [PROTOCOL 30]: Hard refresh to sync Custom Claims
      await result.user.getIdToken(true);

      if (returningUser.role === "carrier") {
        window.location.href = "/carrier";
        return;
      }

      window.location.href = returnPath || "/dashboard";
    } catch (error) {
      toast({ variant: "destructive", title: t("common.error"), description: t("errors.loginFailed") });
      setLoading(false);
    }
  }, [returningUser, formData.password, auth, db, returnPath, t, toast]);

  return { 
    loading, 
    returningUser, 
    formData, 
    setFormData, 
    handleCheckPhone, 
    handleRegister, 
    handleReturningUserLogin 
  };
}
