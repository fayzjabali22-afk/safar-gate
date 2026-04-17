// 'use client';
// /**
//  * @file src/hooks/use-agent-ops.ts
//  * @description THE STERILIZED AGENT REACTOR (V31.0 - SCR-943 - DIAMOND)
//  * [PROTOCOL 16]: Diamond Sterilization. Eradicated all dead comments and ghost logic.
//  * [PROTOCOL 18]: Sovereign Fission. Decoupled from UI.
//  * [PROTOCOL 88]: Atomic link generation with zero redundant writes.
//  */
// import { useState, useCallback } from 'react';
// import { useFirestore } from '@/firebase';
// import { collection, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
// import { getErrorMessage } from '@/lib/error-dictionary';
// import { useToast } from '@/hooks/use-toast';
// import { useLocale } from 'next-intl';

// export function useAgentOps(agentId: string) {
//     const firestore = useFirestore();
//     const { toast } = useToast();
//     const locale = useLocale();
//     const [isSubmitting, setIsSubmitting] = useState(false);
//     const [magicLink, setMagicLink] = useState('');

//     const submitProxyBooking = useCallback(async (
//         tripData: any,
//         onSuccess?: () => void
//     ) => {
//         if (!firestore || !agentId) {
//             toast({ variant: 'destructive', title: 'فشل الهوية', description: 'المعرف الرقمي للوكيل غير صالح.' });
//             return;
//         }

//         setIsSubmitting(true);
//         setMagicLink('');

//         try {
//             const tripsRef = collection(firestore, 'trips');

//             const payload = {
//                 ...tripData,
//                 agentId: agentId,
//                 creatorRole: 'agent',
//                 status: 'Awaiting-Offers',
//                 createdAt: serverTimestamp(),
//                 updatedAt: serverTimestamp(),
//             };

//             const docRef = await addDoc(tripsRef, payload);

//             const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
//             const generatedLink = `${baseUrl}/${locale}/ticket/${docRef.id}`;
//             setMagicLink(generatedLink);

//             const userRef = doc(firestore, 'users', agentId);
//             await updateDoc(userRef, {
//                 activeIntentId: docRef.id,
//                 updatedAt: serverTimestamp(),
//             });

//             toast({ title: 'تم الإنفاذ بنجاح ✅' });
//             if (onSuccess) onSuccess();

//         } catch (error: any) {
//             const msg = getErrorMessage(error.code || 'DEFAULT', 'فشل في ترحيل البيانات.');
//             toast({ variant: 'destructive', title: 'تعثر المفاعل', description: msg });
//         } finally {
//             setIsSubmitting(false);
//         }
//     }, [firestore, agentId, locale, toast]);

//     return {
//         isSubmitting,
//         magicLink,
//         setMagicLink,
//         submitProxyBooking
//     };
// }
"use client";
/**
 * @file src/hooks/use-agent-ops.ts
 * @description THE REINFORCED AGENT REACTOR (V32.0 - SCR-049 - DIAMOND)
 * [SCR-049]: Injected Sovereign Monitoring into proxy booking logic.
 * Protocol 20: No silent failures. All ruptures flow to the Black Box.
 */
import { useState, useCallback } from "react";
import { useFirestore } from "@/firebase";
import { collection, addDoc, serverTimestamp, doc, updateDoc } from "firebase/firestore";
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

  const submitProxyBooking = useCallback(
    async (tripData: any, onSuccess?: () => void) => {
      if (!firestore || !agentId) {
        toast({ variant: "destructive", title: "فشل الهوية", description: "المعرف الرقمي للوكيل غير صالح." });
        return;
      }

      setIsSubmitting(true);
      setMagicLink("");

      try {
        const tripsRef = collection(firestore, "trips");

        const payload = {
          ...tripData,
          agentId: agentId,
          creatorRole: "agent",
          status: "Awaiting-Offers",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        const docRef = await addDoc(tripsRef, payload);

        const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
        const generatedLink = `${baseUrl}/${locale}/ticket/${docRef.id}`;
        setMagicLink(generatedLink);

        const userRef = doc(firestore, "users", agentId);
        await updateDoc(userRef, {
          activeIntentId: docRef.id,
          updatedAt: serverTimestamp(),
        });

        toast({ title: "تم الإنفاذ بنجاح ✅" });
        if (onSuccess) onSuccess();
      } catch (error: any) {
        // [PROTOCOL 20]: Forensic Documentation of Agent Operation Failure
        SovereignBlackBox.reportLethalCrash(error, "AGENT_PROXY_BOOKING_FAILURE", { agentId, tripData });

        const msg = getErrorMessage(error.code || "DEFAULT", "فشل في ترحيل البيانات الميدانية.");
        toast({ variant: "destructive", title: "تعثر المفاعل الميداني", description: msg });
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
