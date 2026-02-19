'use client';

import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirestore } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { suggestOfferPrice, type SuggestOfferPriceInput, type SuggestOfferPriceOutput } from '@/ai/flows/suggest-offer-price-flow';
import type { Trip, Offer } from '@/lib/data';

/**
 * @hook useOfferDialog
 * @description SOVEREIGN OFFER ENGINE [STERILIZED CMD-343]
 * Consolidated logic: Now includes internal handle for sending offers (formerly in carrier-actions).
 */
export function useOfferDialog() {
    const { toast } = useToast();
    const { user } = useUser();
    const firestore = useFirestore();

    const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [priceSuggestion, setPriceSuggestion] = useState<SuggestOfferPriceOutput | null>(null);
    const [isSuggestingPrice, setIsSuggestingPrice] = useState(false);

    const openOfferDialog = (trip: Trip) => {
        setSelectedTrip(trip);
        setPriceSuggestion(null);
        setIsDialogOpen(true);
    };

    const handleSuggestPrice = async () => {
        if (!selectedTrip) return;
        setIsSuggestingPrice(true);
        setPriceSuggestion(null);
        try {
            const input: SuggestOfferPriceInput = {
                origin: selectedTrip.origin,
                destination: selectedTrip.destination,
                passengers: selectedTrip.passengers || 1,
                departureDate: selectedTrip.departureDate,
            };
            const suggestion = await suggestOfferPrice(input);
            setPriceSuggestion(suggestion);
        } catch (error) {
            toast({
                variant: "destructive",
                title: "فشل اقتراح السعر",
                description: "حدث خطأ أثناء التواصل مع الذكاء الاصطناعي."
            });
        } finally {
            setIsSuggestingPrice(false);
        }
    };

    const handleSendOffer = async (offerData: Omit<Offer, 'id' | 'tripId' | 'carrierId' | 'status' | 'createdAt'>): Promise<boolean> => {
        if (!firestore || !user || !selectedTrip) return false;
        
        try {
            const offersCollection = collection(firestore, 'trips', selectedTrip.id, 'offers');
            const offerPayload: Omit<Offer, 'id'> = {
                ...offerData,
                tripId: selectedTrip.id,
                carrierId: user.uid,
                status: 'Pending',
                createdAt: serverTimestamp() as any,
            };

            await addDoc(offersCollection, offerPayload);
            toast({ title: 'تم إرسال العرض بنجاح!', description: 'سيتم إعلام المسافر بعرضك.' });
            setIsDialogOpen(false);
            return true;
        } catch (error) {
            console.error("Error sending offer:", error);
            toast({ variant: 'destructive', title: 'فشل إرسال العرض', description: 'حدث خطأ ما.' });
            return false;
        }
    };

    return {
        selectedTrip,
        isDialogOpen,
        priceSuggestion,
        isSuggestingPrice,
        openOfferDialog,
        setIsDialogOpen,
        handleSuggestPrice,
        handleSendOffer,
    };
}
