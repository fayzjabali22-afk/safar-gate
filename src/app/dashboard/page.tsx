
'use client';

import { useState } from 'react';
import { SearchSection } from '@/components/traveler/dashboard/search-section';
import { TripCard } from '@/components/traveler/dashboard/trip-card';
import type { Trip } from '@/lib/data';

export default function DashboardPage() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  return (
    <main className="min-h-screen bg-slate-50 pb-20" dir="rtl">
      <div className="bg-blue-600 pb-32 pt-10 px-4">
        <div className="container mx-auto max-w-5xl text-center">
          <h1 className="text-3xl font-bold text-white mb-2">سفريات</h1>
          <p className="text-blue-100 mb-0">رفيقك الآمن في كل رحلة</p>
        </div>
      </div>

      <div className="container mx-auto max-w-5xl px-4 -mt-24 relative z-10">
        <SearchSection 
          setTrips={setTrips} 
          setLoading={setLoading} 
          setHasSearched={setHasSearched} 
          loading={loading}
        />

        <div className="space-y-4 mt-6">
          {hasSearched && trips.length === 0 && !loading && (
            <div className="text-center py-10 text-slate-500">لا توجد رحلات متاحة حالياً حسب بحثك.</div>
          )}
          {trips.map((trip) => (
              <TripCard key={trip.id} trip={trip} />
          ))}
        </div>
      </div>
    </main>
  );
}
