'use client';

import { useState, useEffect, useCallback } from 'react';
import { useFirestore } from '@/firebase';
import { collection, query, orderBy, limit, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { getErrorMessage } from '@/lib/error-dictionary';
import { useToast } from '@/hooks/use-toast';

/**
 * @hook useChatPulse
 * @description PROTOCOL 88 & 20: Sovereign Hybrid Chat Reactor [SCR-917].
 * Manages real-time communication for anonymous and authenticated users.
 */

export interface ChatMessage {
    id: string;
    text: string;
    senderId: string;
    senderName: string;
    senderRole: 'carrier' | 'traveler' | 'agent' | 'system';
    createdAt: any;
}

export function useChatPulse(tripId: string, isOpen: boolean) {
    const firestore = useFirestore();
    const { toast } = useToast();
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isSending, setIsSending] = useState(false);
    
    // [SCR-917] Generate or retrieve Anonymous Traveler ID
    const getGuestId = useCallback(() => {
        if (typeof window === 'undefined') return 'guest';
        let guestId = localStorage.getItem('safar_guest_id');
        if (!guestId) {
            guestId = `guest_${Math.random().toString(36).substring(2, 11)}`;
            localStorage.setItem('safar_guest_id', guestId);
        }
        return guestId;
    }, []);

    // [PROTOCOL 88]: Lazy Listening (Only active when chat is OPEN)
    useEffect(() => {
        if (!firestore || !tripId || !isOpen) {
            setMessages([]);
            return;
        }

        const messagesRef = collection(firestore, 'trips', tripId, 'messages');
        const q = query(messagesRef, orderBy('createdAt', 'desc'), limit(50));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedMessages = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as ChatMessage[];
            setMessages(fetchedMessages.reverse()); // Correct chronological order for UI
        }, (error) => {
            // [PROTOCOL 20]: No Silent Errors
            console.error("[Chat Pulse Error]:", error);
            // toast({ variant: 'destructive', title: 'انقطاع الاتصال', description: 'تعذر تحديث الرسائل.' });
        });

        return () => unsubscribe(); // Sever pulse when bubble closes
    }, [firestore, tripId, isOpen]);

    const sendMessage = useCallback(async (text: string, senderName: string = 'مسافر', role: 'carrier' | 'traveler' | 'agent' = 'traveler', currentUserId?: string) => {
        if (!firestore || !text.trim() || !tripId) return;
        
        setIsSending(true);
        try {
            const messagesRef = collection(firestore, 'trips', tripId, 'messages');
            await addDoc(messagesRef, {
                text,
                senderId: currentUserId || getGuestId(),
                senderName,
                senderRole: role,
                createdAt: serverTimestamp()
            });
        } catch (error: any) {
            // [PROTOCOL 20]: Sovereign Error Handling
            console.error("Message Send Failed:", error);
            toast({ 
                variant: 'destructive', 
                title: 'فشل الإرسال', 
                description: getErrorMessage(error.code || 'unknown-error', 'حدث خطأ أثناء إرسال الرسالة.') 
            });
        } finally {
            setIsSending(false);
        }
    }, [firestore, tripId, toast, getGuestId]);

    return { messages, sendMessage, isSending, currentGuestId: getGuestId() };
}