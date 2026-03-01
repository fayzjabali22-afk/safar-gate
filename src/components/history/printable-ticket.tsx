'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer, MapPin, Bus, User, CreditCard, ShieldCheck } from 'lucide-react';
import type { Booking, Trip, UserProfile } from '@/lib/data';
import { getCityName } from '@/lib/constants';
import { useLocale } from 'next-intl';
import { formatDate } from '@/lib/formatters';
import QRCode from "react-qr-code";

interface PrintableTicketProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  trip: Trip;
  booking: Booking;
  carrier: UserProfile | null;
}

/**
 * @component PrintableTicket
 * @description THE OFFICIAL TRAVELER VOUCHER (SC-527)
 * High-contrast, clean document for physical evidence.
 */
export function PrintableTicket({ isOpen, onOpenChange, trip, booking, carrier }: PrintableTicketProps) {
  const locale = useLocale();

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
        window.print();
    }
  };

  const depositPercentage = trip.depositPercentage || 20;
  const depositAmount = (booking.totalPrice * (depositPercentage / 100)).toFixed(2);
  const remainingAmount = (booking.totalPrice - parseFloat(depositAmount)).toFixed(2);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <div className="p-4 border-b bg-background flex justify-between items-center no-print">
            <DialogTitle>تذكرة العبور الرسمية</DialogTitle>
            <Button onClick={handlePrint} size="sm" className="gap-2 bg-turquoise text-black">
                <Printer className="h-4 w-4" />
                طباعة التذكرة
            </Button>
        </div>

        <div className="flex-1 min-h-0 bg-white dark:bg-slate-950 overflow-y-auto print-manifest-container">
            <div className="p-8 space-y-8 max-w-2xl mx-auto text-black smart-ticket-print">
                
                {/* Header: Official Logo Area */}
                <div className="flex justify-between items-center border-b-4 border-black pb-4">
                    <div className="text-right">
                        <h1 className="text-4xl font-black italic">SAFAR GATE</h1>
                        <p className="text-[10px] font-bold tracking-widest uppercase">Traveler Official Voucher</p>
                    </div>
                    <div className="bg-black p-2 rounded text-white text-center">
                        <p className="text-[8px] font-bold">BOOKING ID</p>
                        <p className="text-lg font-black font-mono leading-none">{booking.id.slice(-8).toUpperCase()}</p>
                    </div>
                </div>

                {/* The Path */}
                <div className="text-center py-4 space-y-2">
                    <div className="flex items-center justify-center gap-4 text-3xl font-black">
                        <span>{getCityName(trip.origin, locale)}</span>
                        <span className="opacity-20">←</span>
                        <span>{getCityName(trip.destination, locale)}</span>
                    </div>
                    <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">
                        {formatDate(trip.departureDate, 'EEEE, dd MMMM yyyy', locale)}
                    </p>
                </div>

                {/* Document Grid */}
                <div className="grid grid-cols-2 gap-6">
                    {/* Column 1: Logistics */}
                    <div className="space-y-4 border-r pr-6">
                        <div className="space-y-1">
                            <p className="text-[10px] font-bold uppercase opacity-50 flex items-center gap-1"><MapPin className="h-3 w-3"/> Meeting Point</p>
                            <p className="font-bold text-sm leading-tight">{trip.meetingPoint || 'Main Terminal'}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-[10px] font-bold uppercase opacity-50 flex items-center gap-1"><Bus className="h-3 w-3"/> Vehicle</p>
                            <p className="font-bold text-sm">{carrier?.vehicleType || trip.vehicleType} | {carrier?.plateNumber || trip.vehiclePlateNumber}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-[10px] font-bold uppercase opacity-50 flex items-center gap-1"><CreditCard className="h-3 w-3"/> Financial Balance</p>
                            <div className="bg-slate-100 p-2 rounded border border-black/10">
                                <div className="flex justify-between text-[10px]"><span>Total:</span> <span>{booking.totalPrice} {booking.currency}</span></div>
                                <div className="flex justify-between text-[10px]"><span>Paid Deposit:</span> <span className="text-green-700 font-bold">-{depositAmount} {booking.currency}</span></div>
                                <div className="flex justify-between font-black text-xs border-t border-black/10 mt-1 pt-1">
                                    <span>Due to Captain:</span> <span>{remainingAmount} {booking.currency}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Column 2: Passengers & Verification */}
                    <div className="space-y-4 flex flex-col">
                        <div className="space-y-2 flex-1">
                            <p className="text-[10px] font-bold uppercase opacity-50 flex items-center gap-1"><User className="h-3 w-3"/> Passengers</p>
                            {booking.passengersDetails?.map((pax, idx) => (
                                <div key={idx} className="flex justify-between items-end border-b border-black/5 pb-1">
                                    <div className="text-xs">
                                        <p className="font-bold">{pax.name}</p>
                                        <p className="text-[9px] opacity-60">ID: {pax.documentNumber}</p>
                                    </div>
                                    <span className="text-[8px] font-bold opacity-40">{pax.nationality}</span>
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-center pt-4">
                            <div className="p-2 border-2 border-black/5 rounded-lg">
                                <QRCode value={booking.id} size={80} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer: Legal Safeguard */}
                <div className="pt-8 border-t border-black/10 space-y-4 text-[9px] leading-relaxed text-muted-foreground text-center">
                    <p>
                        <strong>Safar Gate Disclaimer:</strong> This voucher is a digital proof of booking generated by the Safar Gate brokerage platform. 
                        Remaining balance must be paid directly to the carrier upon boarding. Cancellation policies apply as documented at the time of purchase.
                    </p>
                    <div className="flex items-center justify-center gap-2 opacity-30 grayscale">
                        <ShieldCheck className="h-6 w-6" />
                        <span className="font-bold italic">GENUINE SYSTEM GENERATED DOCUMENT</span>
                    </div>
                </div>

            </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
