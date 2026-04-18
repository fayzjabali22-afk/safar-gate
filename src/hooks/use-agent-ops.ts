"use client";

/**
 * @file src/hooks/use-agent-ops.ts
 * @description THE REINFORCED AGENT REACTOR (V33.0 - DIAMOND FORTIFIED)
 * [PROTOCOL 16]: Diamond Sterilization. Logical Artery only.
 * [PROTOCOL 88]: Resource Protected. Atomic writes via runTransaction to enforce SSOT.
 * [SCR-087]: Fully translated to Arabic and documented in Black Box.
 */

import { useState, useCallback } from "react";
import { useFirestore } from "@/firebase";
import { collection, addDoc, serverTimestamp, doc, runTransaction } from "firebase/firestore";
import { getErrorMessage } from "@/lib/error-dictionary";
import { useToast } from "@/hooks/use-toast";
import { useLocale } from "next-intl";
import { SovereignBlackBox } from "@/lib/sovereign-monitor";

export function useAgentOps(agentId: string) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const locale = useLocale();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [magicLink, setMagicLink] = useState("");

  /**
   * submitProxyBooking: المفاعل الذري لإنشاء الحجز بالإنابة وتوليد الختم الرقمي
   */
  const submitProxyBooking = useCallback(
    async (tripData: any, onSuccess?: () => void) => {
      if (!firestore || !agentId) {
        toast({ variant: "destructive", title: "خلل في الهوية", description: "المعرف الرقمي للوكيل غير صالح." });
        return;
      }

      setIsSubmitting(true);
      setMagicLink("");

      try {
        let generatedTripId = '';

        // [PROTOCOL 88]: Atomic Operation to ensure Trip creation & User Intent link
        await runTransaction(firestore, async (transaction) => {
          const tripsRef = collection(firestore, "trips");
          const userRef = doc(firestore, "users", agentId);
          
          // 1. Create the Trip Proxy
          const payload = {
            ...tripData,
            agentId: agentId,
            creatorRole: "agent",
            status: "Awaiting-Offers",
            offersCount: 0,
            viewedAt: null, // Initial State for the Sovereign Eye
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          const newTripRef = doc(tripsRef);
          generatedTripId = newTripRef.id;
          transaction.set(newTripRef, payload);

          // 2. Link to Agent's Active Intent for tracking
          transaction.update(userRef, {
            activeIntentId: generatedTripId,
            updatedAt: serverTimestamp(),
          });
        });

        // 3. Generate the Magic Link (Visual Portal)
        const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
        const finalLink = `${baseUrl}/${locale}/ticket/${generatedTripId}`;
        setMagicLink(finalLink);

        toast({ title: "تم التشميع السيادي بنجاح ✅", description: "تم توليد الرابط السحري للرحلة." });
        if (onSuccess) onSuccess();

      } catch (error: any) {
        // [PROTOCOL 20]: Digital Immune System Injection
        SovereignBlackBox.reportLethalCrash(error, "AGENT_PROXY_BOOKING_FAILURE", { agentId, tripData });

        const msg = getErrorMessage(error.code || "DEFAULT", "فشل في ترحيل البيانات الميدانية.");
        toast({ variant: "destructive", title: "تعثر المفاعل", description: msg });
      } finally {
        setIsSubmitting(false);
      }
    },
    [firestore, agentId, locale, toast],
  );

  return {
    isSubmitting,
    magicLink,
    setMagicLink,
    submitProxyBooking,
  };
}