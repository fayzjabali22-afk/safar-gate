'use client';

import { useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from '@/components/ui/dialog';
import { useCollection, useFirestore, useUser } from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { Loader2, Users, Printer, MapPin, Bus, Calendar as CalendarIcon, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { Booking, Trip, UserProfile } from '@/lib/data';
import { ScrollArea } from '../ui/scroll-area';
import { useUserProfile } from '@/hooks/use-user-profile';
import { getCityName } from '@/lib/constants';
import { useLocale } from 'next-intl';
import { formatDate } from '@/lib/formatters';

interface TripManifestDialogProps {
  tripId: string | null;
  trip?: Trip | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * @component TripManifestDialog
 * @description THE OFFICIAL SOVEREIGN MANIFEST (SC-524)
 * Generates an official passenger list compliant with border standards.
 * Supports logical printing via window.print() and CSS media queries.
 */
export function TripManifestDialog({ tripId, trip, open, onOpenChange }: TripManifestDialogProps) {
  const firestore = useFirestore();
  const { user } = useUser();
  const { profile } = useUserProfile();
  const locale = useLocale();

  const bookingsQuery = useMemo(() => {
    if (!open || !tripId || !firestore || !user) return null;
    return query(
        collection(firestore, 'bookings'),
        where('tripId', '==', tripId),
        where('carrierId', '==', user.uid),
        where('status', 'in', ['Confirmed', 'Completed'])
      );
  }, [open, tripId, firestore, user]);

  const { data: bookings, isLoading } = useCollection<Booking>(bookingsQuery);

  const allPassengers = useMemo(() => {
    if (!bookings) return [];
    return bookings.flatMap(b => 
        (b.passengersDetails || []).map(p => ({ 
            ...p, 
            bookingId: b.id,
            totalSeats: b.seats,
            currency: b.currency
        }))
    ).sort((a,b) => a.name.localeCompare(b.name, 'ar'));
  }, [bookings]);

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
        window.print();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[95vh] flex flex-col p-0 overflow-hidden">
        
        {/* 🛠️ NAVIGATION BAR (Hidden during print) */}
        <div className="p-4 border-b bg-background flex justify-between items-center no-print">
            <div className="flex items-center gap-2">
                <div className="bg-primary/10 p-2 rounded-full">
                    <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                    <DialogTitle className="text-lg">كشف الركاب الرسمي</DialogTitle>
                    <DialogDescription className="text-[10px]">Passenger Manifest v2.4 (Official)</DialogDescription>
                </div>
            </div>
            <Button onClick={handlePrint} variant="default" size="sm" className="gap-2 bg-turquoise text-black hover:bg-turquoise/90">
                <Printer className="h-4 w-4" />
                طباعة الكشف الرسمي
            </Button>
        </div>

        {/* 📄 THE OFFICIAL DOCUMENT AREA */}
        <div className="flex-1 min-h-0 bg-white dark:bg-slate-950 overflow-hidden print-manifest-container">
            <ScrollArea className="h-full">
                <div className="p-6 md:p-10 space-y-8 max-w-3xl mx-auto text-black dark:text-white">
                    
                    {/* 🏛️ HEADER: Official Identity */}
                    <div className="flex justify-between items-start border-b-2 border-black pb-6">
                        <div className="space-y-1">
                            <h1 className="text-3xl font-black tracking-tighter">SAFAR GATE</h1>
                            <p className="text-sm font-bold uppercase tracking-widest opacity-70">International Land Transport</p>
                            {profile?.officeName && <p className="text-lg font-bold text-primary mt-2">{profile.officeName}</p>}
                        </div>
                        <div className="text-left space-y-1 text-xs font-mono">
                            <p>REF: {tripId?.slice(-8).toUpperCase()}</p>
                            <p>DATE: {trip?.departureDate ? formatDate(trip.departureDate, 'dd/MM/yyyy', locale) : '--'}</p>
                            <p>TIME: {trip?.departureDate ? formatDate(trip.departureDate, 'hh:mm a', locale) : '--'}</p>
                        </div>
                    </div>

                    {/* 🚗 TRIP SPECS: Vehicle & Route */}
                    <div className="grid grid-cols-2 gap-8 text-sm">
                        <div className="space-y-3">
                            <h3 className="font-bold flex items-center gap-2 border-b border-black/10 pb-1">
                                <Bus className="h-4 w-4" /> تفاصيل المركبة
                            </h3>
                            <p><span className="opacity-60">النوع:</span> <span className="font-bold">{profile?.vehicleType || trip?.vehicleType || '--'}</span></p>
                            <p><span className="opacity-60">اللوحة:</span> <span className="font-bold ltr">{profile?.plateNumber || trip?.vehiclePlateNumber || '--'}</span></p>
                            {profile?.sidePanelNumber && <p><span className="opacity-60">اللوحة الجانبية:</span> <span className="font-bold">{profile.sidePanelNumber}</span></p>}
                        </div>
                        <div className="space-y-3">
                            <h3 className="font-bold flex items-center gap-2 border-b border-black/10 pb-1">
                                <MapPin className="h-4 w-4" /> خط السير
                            </h3>
                            <p className="text-lg font-black">
                                {getCityName(trip?.origin || '', locale)} 
                                <span className="mx-2 opacity-30">◄</span> 
                                {getCityName(trip?.destination || '', locale)}
                            </p>
                            <p><span className="opacity-60">نقطة التجمع:</span> <span className="font-bold">{trip?.meetingPoint || 'المكتب الرئيسي'}</span></p>
                        </div>
                    </div>

                    {/* 👥 THE MASTER TABLE */}
                    <div className="space-y-4">
                        <h3 className="font-bold flex items-center gap-2 border-b-2 border-black pb-2 text-xl">
                            <Users className="h-5 w-5" /> كشف الركاب (MANIFEST)
                        </h3>
                        
                        {isLoading ? (
                            <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin opacity-20" /></div>
                        ) : !allPassengers.length ? (
                            <div className="text-center py-12 border-2 border-dashed rounded-xl opacity-30 font-bold">لا يوجد ركاب مؤكدين على هذه الرحلة</div>
                        ) : (
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="bg-slate-100 dark:bg-slate-900">
                                        <th className="w-10 text-center">#</th>
                                        <th className="text-right">اسم الراكب بالكامل</th>
                                        <th className="text-center">الجنسية</th>
                                        <th className="text-center">رقم الوثيقة</th>
                                        <th className="text-center">الفئة</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {allPassengers.map((pax, idx) => (
                                        <tr key={`${pax.bookingId}-${idx}`} className="border-b border-black/5">
                                            <td className="text-center font-mono py-3">{idx + 1}</td>
                                            <td className="font-bold py-3">{pax.name}</td>
                                            <td className="text-center py-3">{pax.nationality}</td>
                                            <td className="text-center font-mono py-3">{pax.documentNumber}</td>
                                            <td className="text-center py-3">
                                                <Badge variant="outline" className="text-[10px] h-5 px-1.5 border-black/20 text-black dark:text-white">
                                                    {pax.type === 'adult' ? 'بالغ' : pax.type === 'minor' ? 'قاصر' : 'رضيع'}
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>

                    {/* ✍️ FOOTER: Signatures & Seal */}
                    <div className="pt-12 grid grid-cols-2 gap-12">
                        <div className="space-y-8">
                            <p className="text-xs font-bold uppercase opacity-50">Captain Signature / توقيع الكابتن</p>
                            <div className="border-b border-black w-48 h-10"></div>
                        </div>
                        <div className="flex flex-col items-end text-left space-y-2">
                            <div className="w-24 h-24 border-2 border-black/20 flex items-center justify-center rounded-lg text-[8px] text-center p-2 opacity-30 grayscale">
                                <ShieldCheck className="h-8 w-8 mb-1" />
                                SAFAR GATE<br/>OFFICIAL SEAL
                            </div>
                            <p className="text-[8px] opacity-40 font-mono">ISSUED BY SAFAR SYSTEM AT: {new Date().toLocaleString()}</p>
                        </div>
                    </div>

                </div>
            </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}