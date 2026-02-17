'use client';

import { useCarrierInbox } from '@/hooks/use-carrier-inbox';
import { useOfferDialog } from '@/hooks/use-offer-dialog';

import { BookingActionCard } from '@/components/carrier/booking-action-card';
import { Skeleton } from '@/components/ui/skeleton';
import { Inbox, ArrowRightLeft, Zap, Check } from 'lucide-react';
import type { Trip } from '@/lib/data';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getCityName } from '@/lib/constants';
import { OfferDialog } from '@/components/carrier/offer-dialog';
import { FromCarrierInfo } from '@/components/carrier/from-carrier-info';


export default function BookingRequestsPage() {
  const { bookings, directTrips, transfers, loading, handleAcceptTransfer, handleBookingUpdate } = useCarrierInbox();
  const {
    selectedTrip,
    isDialogOpen,
    priceSuggestion,
    isSuggestingPrice,
    openOfferDialog,
    setIsDialogOpen,
    handleSuggestPrice,
    handleSendOffer,
  } = useOfferDialog();

  const hasItems = (bookings?.length || 0) + (directTrips?.length || 0) + (transfers?.length || 0) > 0;

  return (
    <>
        {loading && (
            <div className="space-y-4">
                <Skeleton className="h-32 w-full rounded-xl" />
                <Skeleton className="h-32 w-full rounded-xl" />
            </div>
        )}

        {!loading && !hasItems && (
            <div className="flex flex-col items-center justify-center py-20 text-center opacity-60">
                <div className="bg-muted p-4 rounded-full mb-4">
                    <Inbox className="h-10 w-10 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold">صندوق الوارد نظيف</h3>
                <p className="text-sm text-muted-foreground max-w-xs">
                    لا توجد طلبات معلقة حالياً. استمتع بوقتك أو ابحث عن ركاب في السوق.
                </p>
            </div>
        )}
        
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
            {transfers && transfers.length > 0 && (
                <section className="space-y-3">
                    <h2 className="text-sm font-bold text-red-600 flex items-center gap-2">
                        <ArrowRightLeft className="h-4 w-4" /> طلبات نقل طارئة
                        <Badge variant="destructive" className="h-5 px-1.5">{transfers.length}</Badge>
                    </h2>
                    {transfers.map(req => (
                        <div key={req.id} className="border-2 border-red-100 bg-red-50/50 rounded-xl p-4 space-y-3 shadow-sm">
                            <FromCarrierInfo carrierId={req.fromCarrierId} />
                            <div className="text-xs text-muted-foreground bg-background/60 p-2 rounded">
                                <p><strong>الرحلة:</strong> {getCityName(req.tripDetails.origin)} ➝ {getCityName(req.tripDetails.destination)}</p>
                                <p><strong>عدد الركاب:</strong> {req.tripDetails.passengerCount}</p>
                                <p><strong>التاريخ:</strong> {new Date(req.tripDetails.departureDate).toLocaleDateString('ar-EG')}</p>
                            </div>
                            <Button variant="destructive" className="w-full" onClick={() => handleAcceptTransfer(req)}>
                                <Check className="ml-2 h-4 w-4" />
                                قبول واستلام
                            </Button>
                        </div>
                    ))}
                </section>
            )}

            {directTrips && directTrips.length > 0 && (
                <section className="space-y-3">
                    <h2 className="text-sm font-bold text-blue-600 flex items-center gap-2">
                        <Zap className="h-4 w-4" /> طلبات خاصة مباشرة
                        <Badge className="bg-blue-100 text-blue-700 h-5 px-1.5 hover:bg-blue-200">{directTrips.length}</Badge>
                    </h2>
                    {directTrips.map(trip => (
                        <div key={trip.id} className="border border-blue-200 bg-blue-50/30 rounded-xl p-4 shadow-sm">
                            <div className="flex justify-between mb-2">
                                <span className="font-bold text-sm">طلب خاص لك</span>
                                <span className="text-xs text-muted-foreground">ينتظر العرض</span>
                            </div>
                            <div className="text-sm font-medium mb-4">
                                {getCityName(trip.origin)} ⬅ {getCityName(trip.destination)}
                            </div>
                            <Button className="w-full bg-blue-600 text-white hover:bg-blue-700" onClick={() => openOfferDialog(trip)}>
                                تقديم عرض سعر
                            </Button>
                        </div>
                    ))}
                </section>
            )}

            {bookings && bookings.length > 0 && (
                <section className="space-y-3">
                    <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                        <Inbox className="h-4 w-4" /> طلبات الحجز المعلقة
                        <Badge variant="secondary" className="h-5 px-1.5">{bookings.length}</Badge>
                    </h2>
                    <div className="grid gap-4 md:grid-cols-2">
                        {bookings.map(booking => (
                            <BookingActionCard 
                                key={booking.id} 
                                booking={booking}
                                onAccept={(id) => handleBookingUpdate(id, 'accept')}
                                onReject={(id) => handleBookingUpdate(id, 'reject')}
                            />
                        ))}
                    </div>
                </section>
            )}
        </div>
        
        {selectedTrip && (
            <OfferDialog
                isOpen={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                trip={selectedTrip}
                suggestion={priceSuggestion}
                isSuggestingPrice={isSuggestingPrice}
                onSuggestPrice={handleSuggestPrice}
                onSendOffer={handleSendOffer}
            />
        )}
    </>
  );
}
