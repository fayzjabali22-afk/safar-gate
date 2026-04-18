'use client';

/**
 * @component OfferDecisionRoom
 * @description THE INTELLIGENT COMMAND CENTER (STERILIZED - V3.0 - SCR-088)
 * [SCR-088]: Full Arabic Localization. Enforced Protocol 16 (Loose Coupling).
 */

import { useState, useMemo, useCallback } from 'react';
import type { Offer, Trip, UserProfile } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { ArrowRight, Star, DollarSign, LayoutGrid, Clock, Loader2 } from 'lucide-react';
import { cn, triggerHaptic } from '@/lib/utils';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where, documentId } from 'firebase/firestore';
import { OfferCard } from '@/components/offer-card';
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from '@/components/ui/carousel';
import { Skeleton } from '@/components/ui/skeleton';
import { useTranslations } from 'next-intl';

interface OfferDecisionRoomProps {
  trip: Trip;
  offers: Offer[];
  onAcceptOffer: (trip: Trip, offer: Offer) => void;
  isProcessing: boolean;
  onBack: () => void;
}

export function OfferDecisionRoom({ trip, offers, onAcceptOffer, isProcessing, onBack }: OfferDecisionRoomProps) {
  const [sortMode, setSortMode] = useState<'recommended' | 'price' | 'rating'>('recommended');
  const firestore = useFirestore();
  const t = useTranslations('statusCards');

  const carrierIds = useMemo(() => [...new Set(offers.map(o => o.carrierId))], [offers]);

  const carriersQuery = useMemoFirebase(() => {
    if (!firestore || carrierIds.length === 0) return null;
    return query(collection(firestore, 'users'), where(documentId(), 'in', carrierIds.slice(0, 10)));
  }, [firestore, carrierIds]);

  const { data: carriers, isLoading: isLoadingCarriers } = useCollection<UserProfile>(carriersQuery);

  const carriersMap = useMemo(() => {
    const map = new Map<string, UserProfile>();
    carriers?.forEach(c => map.set(c.id, c));
    return map;
  }, [carriers]);

  const processedOffers = useMemo(() => {
    if (isLoadingCarriers || !offers.length) return [];

    const enriched = offers.map(offer => {
      const carrier = carriersMap.get(offer.carrierId);
      return carrier ? {
        ...offer,
        carrierRating: carrier.ratingStats?.average || 0,
        carrierTier: carrier.ratingStats?.tier || 'BRONZE',
      } : null;
    }).filter(Boolean);

    if (!enriched.length) return [];

    const minPrice = Math.min(...enriched.map(o => o!.price).filter(p => p > 0));
    const maxRating = Math.max(...enriched.map(o => o!.carrierRating));

    const finalized = enriched.map(o => ({
      ...o!,
      isLowestPrice: o!.price === minPrice,
      isHighestRated: o!.carrierRating === maxRating && maxRating > 0,
    }));

    return finalized.sort((a, b) => {
      if (sortMode === 'price') return a.price - b.price;
      if (sortMode === 'rating') return b.carrierRating - a.carrierRating;
      return (b.carrierRating * 10 - b.price) - (a.carrierRating * 10 - a.price);
    });
  }, [offers, sortMode, carriersMap, isLoadingCarriers]);

  const handleSortChange = useCallback((mode: 'recommended' | 'price' | 'rating') => {
    triggerHaptic('light');
    setSortMode(mode);
  }, []);

  if (isLoadingCarriers && offers.length > 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary opacity-30" />
        <p className="text-xs font-bold text-muted-foreground animate-pulse">جاري استحضار عروض النواقل...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-2">
        <Button variant="ghost" size="sm" onClick={onBack} className="w-fit gap-2 text-muted-foreground font-bold hover:text-primary">
          <ArrowRight className="h-4 w-4" /> رجوع للموجز
        </Button>
        <div className="flex gap-1.5 bg-muted/20 p-1 rounded-xl border border-white/5">
          <Button 
            variant={sortMode === 'recommended' ? 'default' : 'ghost'} 
            size="sm" 
            onClick={() => handleSortChange('recommended')} 
            className="h-9 px-4 text-[10px] font-black gap-2 rounded-lg"
          >
            <LayoutGrid className="h-3 w-3" /> المقترح
          </Button>
          <Button 
            variant={sortMode === 'price' ? 'default' : 'ghost'} 
            size="sm" 
            onClick={() => handleSortChange('price')} 
            className="h-9 px-4 text-[10px] font-black gap-2 rounded-lg"
          >
            <DollarSign className="h-3 w-3" /> الأوفر
          </Button>
          <Button 
            variant={sortMode === 'rating' ? 'default' : 'ghost'} 
            size="sm" 
            onClick={() => handleSortChange('rating')} 
            className="h-9 px-4 text-[10px] font-black gap-2 rounded-lg"
          >
            <Star className="h-3 w-3" /> الأفضل
          </Button>
        </div>
      </div>

      <div className="relative">
        <Carousel opts={{ align: "start", direction: 'rtl' }} className="w-full">
          <CarouselContent className="-ml-4">
            {processedOffers.map((offer) => (
              <CarouselItem key={offer.id} className="pl-4 basis-[88%] md:basis-1/2 lg:basis-1/3">
                <OfferCard
                  offer={offer}
                  carrier={carriersMap.get(offer.carrierId)!}
                  onAccept={() => onAcceptOffer(trip, offer as any)}
                  isAccepting={isProcessing}
                  trip={trip}
                />
              </CarouselItem>
            ))}
          </CarouselContent>
          <div className="hidden md:block">
            <CarouselPrevious className="absolute -right-12 top-1/2" />
            <CarouselNext className="absolute -left-12 top-1/2" />
          </div>
        </Carousel>
      </div>

      <div className="flex flex-col items-center gap-2 opacity-40">
        <div className="h-px w-24 bg-primary/20" />
        <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">
          {processedOffers.length} عروض متوفرة حالياً • اسحب للمقارنة
        </p>
      </div>
    </div>
  );
}
