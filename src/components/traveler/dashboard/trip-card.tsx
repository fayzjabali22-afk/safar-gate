
'use client';

import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import type { Trip } from '@/lib/data';

export function TripCard({ trip }: { trip: Trip }) {
  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 text-right">
      <div className="font-bold text-lg">{trip.origin} ⬅ {trip.destination}</div>
      <div className="text-slate-500 text-sm">{format(trip.departureDate ? new Date(trip.departureDate) : new Date() || new Date(), "PPP p", { locale: ar })}</div>
      <div className="mt-2 font-bold text-blue-600">{trip.price} دينار</div>
    </div>
  );
}
