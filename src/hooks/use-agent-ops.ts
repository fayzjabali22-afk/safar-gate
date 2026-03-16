'use client';
/**
 * @file src/hooks/use-agent-ops.ts
 * @description PROTOCOL P18: Sovereign Fission. Extracted Backend Logic for Agent Proxy Booking.
 * [SC-913]: Atomic Proxy Injection & Magic Link Generation.
 */
import { useState, useCallback } from 'react';
import { useFirestore } from '@/firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { getErrorMessage } from '@/lib/error-dictionary';
import { useToast } from '@/hooks/use-toast';
import { useLocale } from 'next-intl';

export function useAgentOps(agentId: string) {
    const firestore = useFirestore();
    const { toast } = useToast();
    const locale = useLocale();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [magicLink, setMagicLink] = useState('');

    /**
     * Executes the proxy booking transaction and generates a magic link.
     */
    const submitProxyBooking = useCallback(async (
        tripData: any, 
        onSuccess?: () => void
    ) => {
        if (!firestore || !agentId) {
            toast({ variant: 'destructive', title: 'خطأ في الهوية', description: 'المعرف الرقمي للوكيل غير موجود.' });
            return;
        }

        setIsSubmitting(true);
        setMagicLink('');

        try {
            // [SC-913] Atomic Proxy Injection: Constructing the Sovereign Record
            const tripsRef = collection(firestore, 'trips');
            
            const payload = {
                ...tripData,
                agentId: agentId,
                creatorRole: 'agent',
                status: 'Awaiting-Offers', 
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
            };

            const docRef = await addDoc(tripsRef, payload);

            // [PROTOCOL 88]: Local Link Generation to bypass redundant Cloud Function calls
            const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
            const generatedLink = `${baseUrl}/${locale}/ticket/${docRef.id}`;
            setMagicLink(generatedLink);

            // [SC-913] Engage the Pulse: Link the intent to the Agent's profile
            const userRef = doc(firestore, 'users', agentId);
            await updateDoc(userRef, {
                activeIntentId: docRef.id,
                updatedAt: serverTimestamp(),
            });

            toast({ title: 'عملية سيادية ناجحة ✅', description: 'تم إدراج الطلب وتوليد الرابط السحري.' });
            if (onSuccess) onSuccess();

        } catch (error: any) {
            // Protocol 20: Digital Immune System - Standardized Error Guidance
            const sovereignError = getErrorMessage(error.code || 'unknown-error', 'فشل في ترحيل بيانات الحجز.');
            toast({ variant: 'destructive', title: 'فشل الإنفاذ', description: sovereignError });
        } finally {
            setIsSubmitting(false);
        }
    }, [firestore, agentId, locale, toast]);

    return {
        isSubmitting,
        magicLink,
        setMagicLink,
        submitProxyBooking
    };
}
