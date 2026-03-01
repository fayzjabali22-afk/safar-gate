'use client';

import type { Offer, UserProfile } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DollarSign, ShieldCheck, CheckCircle2, Star, Info, Car, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface OfferCardProps {
  offer: any; // Enriched with isLowestPrice, isHighestRated, etc.
  carrier: UserProfile; 
  onAccept: () => void;
  isAccepting: boolean;
}

/**
 * @component OfferCard
 * @description THE TRANSPARENT SHIELD (STERILIZED - SC-137)
 * Strictly enforces visibility of conditions and price markers as per Sovereign Mandate.
 */
export function OfferCard({ offer, carrier, onAccept, isAccepting }: OfferCardProps) {
    return (
        <div className={cn(
            "relative bg-card border rounded-2xl overflow-hidden shadow-sm transition-all h-full flex flex-col",
            offer.isLowestPrice && "border-green-500/50 ring-1 ring-green-500/20",
            offer.isHighestRated && !offer.isLowestPrice && "border-amber-500/50 ring-1 ring-amber-500/20"
        )}>
            {/* 🛡️ Sovereign Markers Area */}
            <div className="absolute top-3 right-3 left-3 flex justify-between z-10 pointer-events-none">
                {offer.isLowestPrice && (
                    <Badge className="bg-green-600 text-white gap-1 shadow-md border-0">
                        <DollarSign className="h-3 w-3" /> الأوفر سعراً
                    </Badge>
                )}
                {offer.isHighestRated && (
                    <Badge className="bg-amber-500 text-white gap-1 shadow-md border-0 ml-auto">
                        <Star className="h-3 w-3 fill-current" /> الأعلى تقييماً
                    </Badge>
                )}
            </div>

            <div className="p-5 pt-12 flex-1 flex flex-col space-y-4">
                {/* Carrier Identity */}
                <div className="flex flex-col items-center text-center space-y-2">
                    <Avatar className="h-16 w-16 border-2 border-background shadow-sm">
                        <AvatarImage src={carrier.photoURL || "/default-avatar.png"} alt={carrier.firstName} />
                        <AvatarFallback>{carrier.firstName?.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                        <h3 className="font-bold text-lg leading-none">{carrier.firstName} {carrier.lastName}</h3>
                        <div className="flex items-center justify-center gap-1 text-amber-500 text-xs mt-1">
                            <Star className="h-3 w-3 fill-current" />
                            <span className="font-bold">{carrier.ratingStats?.average?.toFixed(1) || 'جديد'}</span>
                            <span className="text-muted-foreground font-normal">({carrier.ratingStats?.count || 0})</span>
                        </div>
                    </div>
                </div>

                <div className="h-px bg-border/50 w-full" />

                {/* Price Display */}
                <div className="flex flex-col items-center justify-center py-2 bg-muted/20 rounded-xl">
                    <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-black text-primary">{offer.price}</span>
                        <span className="text-sm font-bold text-muted-foreground">{offer.currency}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">السعر الإجمالي للرحلة</p>
                </div>

                {/* Vehicle & Duration Details */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-2 p-2 bg-secondary/30 rounded-lg">
                        <Car className="h-3.5 w-3.5 text-primary" />
                        <span className="truncate">{offer.vehicleType}</span>
                    </div>
                    <div className="flex items-center gap-2 p-2 bg-secondary/30 rounded-lg">
                        <Clock className="h-3.5 w-3.5 text-primary" />
                        <span>{offer.estimatedDurationHours} سـ</span>
                    </div>
                </div>

                {/* ⚖️ ARTICLE 20: MANDATORY CONDITIONS BOX */}
                <div className="space-y-1.5 pt-2">
                    <p className="text-[10px] font-bold text-muted-foreground flex items-center gap-1">
                        <Info className="h-3 w-3" /> شروط وملاحظات الناقل:
                    </p>
                    <div className="p-3 bg-muted/50 rounded-lg border border-dashed text-xs leading-relaxed text-foreground/90 max-h-24 overflow-y-auto ltr:text-left rtl:text-right">
                        {offer.notes || offer.conditions || "لا توجد شروط إضافية معلنة من قبل الناقل لهذا العرض."}
                    </div>
                </div>
            </div>

            <div className="p-4 bg-muted/30 border-t mt-auto">
                <Button 
                    className="w-full h-12 gap-2 font-bold text-base shadow-lg active:scale-95 transition-transform" 
                    onClick={onAccept}
                    disabled={isAccepting}
                >
                    {isAccepting ? <Loader2 className="h-5 w-5 animate-spin" /> : (
                        <>
                            <CheckCircle2 className="h-5 w-5" />
                            قبول العرض والتحويل
                        </>
                    )}
                </Button>
            </div>
        </div>
    );
}
