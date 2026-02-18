'use client';
import { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import type { Trip, UserProfile, TransferRequest } from '@/lib/data';
import { Loader2, Send, Users, ArrowRight, UserCheck, Search, ShieldCheck } from 'lucide-react';
import { useCollection, useFirestore, useUser, addDocumentNonBlocking } from '@/firebase';
import { collection, query, where, serverTimestamp } from 'firebase/firestore';
import { Input } from '../ui/input';
import { Avatar, AvatarFallback } from '../ui/avatar';
import { Skeleton } from '../ui/skeleton';
import { getCityName } from '@/lib/constants';
import { formatTripId } from '@/lib/formatters';

interface TransferRequestDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  trip: Trip | null;
}

function CarrierListItem({ carrier, onSelect, isSelected }: { carrier: UserProfile, onSelect: (carrier: UserProfile) => void, isSelected: boolean }) {
    return (
        <div 
            className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all border-2 ${isSelected ? 'bg-primary/10 border-primary shadow-sm' : 'hover:bg-muted/50 border-transparent'} `}
            onClick={() => onSelect(carrier)}
        >
            <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10 border">
                    <AvatarFallback className="bg-primary/5 text-primary font-bold">{carrier.firstName?.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="font-bold text-sm">{carrier.firstName} {carrier.lastName}</p>
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full w-fit">
                        <ShieldCheck className="h-2.5 w-2.5" />
                        <span>نفس المسار الموثق</span>
                    </div>
                </div>
            </div>
            {isSelected && <UserCheck className="h-5 w-5 text-primary animate-in zoom-in" />}
        </div>
    )
}

/**
 * @file src/components/carrier/transfer-request-dialog.tsx
 * @description TRANSFER HANDSHAKE UNIT [STERILIZED CMD-325]
 * Filters carriers strictly by jurisdiction to ensure professional alignment.
 */
export function TransferRequestDialog({ isOpen, onOpenChange, trip }: TransferRequestDialogProps) {
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedCarrier, setSelectedCarrier] = useState<UserProfile | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const carriersQuery = useMemo(() => {
        if (!firestore || !trip || !user) return null;
        // [CMD-325] Sovereign Logic: Only fetch peers within the same documented route
        return query(
            collection(firestore, 'users'),
            where('role', '==', 'carrier'),
            where('jurisdiction.origin', '==', trip.origin),
            where('jurisdiction.destination', '==', trip.destination),
        );
    }, [firestore, trip, user]);

    const { data: availableCarriers, isLoading } = useCollection<UserProfile>(carriersQuery);
    
    const filteredCarriers = useMemo(() => {
        if (!availableCarriers) return [];
        return availableCarriers.filter(c => 
            c.id !== user?.uid && 
            (c.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
             c.lastName?.toLowerCase().includes(searchTerm.toLowerCase()))
        );
    }, [availableCarriers, searchTerm, user]);

    const handleSendRequest = async () => {
        if (!firestore || !user || !trip || !selectedCarrier) return;
        
        setIsSubmitting(true);
        try {
            const transferRequestsCollection = collection(firestore, 'transferRequests');
            
            const newTransferRequest: Omit<TransferRequest, 'id'> = {
                originalTripId: trip.id,
                fromCarrierId: user.uid,
                toCarrierId: selectedCarrier.id,
                status: 'pending',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                tripDetails: {
                    origin: trip.origin,
                    destination: trip.destination,
                    departureDate: trip.departureDate,
                    passengerCount: trip.bookingIds?.length || 0
                }
            };
            
            await addDocumentNonBlocking(transferRequestsCollection, newTransferRequest);

            toast({
                title: 'تم إرسال طلب النقل بنجاح! 🔄',
                description: `بانتظار موافقة الناقل ${selectedCarrier.firstName}.`,
            });
            onOpenChange(false);
            
        } catch (error) {
             toast({ variant: 'destructive', title: 'فشل إرسال الطلب' });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md rounded-3xl">
                <DialogHeader className="text-right">
                    <DialogTitle className="flex items-center gap-2">
                        <ArrowRightLeft className="h-5 w-5 text-primary" />
                        نقل أمانة الرحلة
                    </DialogTitle>
                    <DialogDescription className="text-xs">
                        اختر زميلاً مؤهلاً لاستلام الركاب والالتزامات المالية.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="p-4 bg-muted/30 rounded-2xl border border-dashed border-primary/20">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-[10px] font-black text-muted-foreground uppercase font-mono tracking-widest">{formatTripId(trip?.id)}</span>
                            <div className="flex items-center gap-1 bg-background px-2 py-0.5 rounded-full border text-[10px] font-bold">
                                <Users className="h-3 w-3" /> {trip?.bookingIds?.length || 0} ركاب
                            </div>
                        </div>
                        <p className="font-bold text-sm text-center">
                            {getCityName(trip?.origin || '')} <ArrowRight className="inline h-3 w-3 text-primary mx-1"/> {getCityName(trip?.destination || '')}
                        </p>
                    </div>

                    <div className="relative">
                        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input 
                            placeholder="ابحث عن زميل متاح..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pr-10 h-11 bg-muted/20"
                        />
                    </div>
                    
                    <ScrollArea className="h-64 rounded-2xl border bg-muted/5">
                        <div className="p-3 space-y-2">
                            {isLoading ? (
                                <div className="space-y-2">
                                    <Skeleton className="h-16 w-full rounded-xl" />
                                    <Skeleton className="h-16 w-full rounded-xl" />
                                </div>
                            ) : filteredCarriers.length > 0 ? (
                                filteredCarriers.map(carrier => (
                                    <CarrierListItem 
                                        key={carrier.id} 
                                        carrier={carrier}
                                        onSelect={setSelectedCarrier}
                                        isSelected={selectedCarrier?.id === carrier.id}
                                    />
                                ))
                            ) : (
                                 <div className="p-10 text-center text-muted-foreground opacity-50 flex flex-col items-center gap-2">
                                    <Search className="h-8 w-8" />
                                    <p className="text-xs font-bold">لم يتم العثور على ناقلين مؤهلين حالياً على هذا المسار.</p>
                                 </div>
                            )}
                        </div>
                    </ScrollArea>
                </div>
                
                <DialogFooter className="gap-2 pt-4">
                    <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} className="rounded-xl">إلغاء</Button>
                    <Button 
                        type="button" 
                        onClick={handleSendRequest} 
                        disabled={!selectedCarrier || isSubmitting}
                        className="rounded-xl flex-1 font-bold shadow-lg"
                    >
                        {isSubmitting ? <Loader2 className="ml-2 h-4 w-4 animate-spin"/> : <Send className="ml-2 h-4 w-4"/>}
                        إرسال طلب النقل
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
import { ArrowRightLeft } from 'lucide-react';
