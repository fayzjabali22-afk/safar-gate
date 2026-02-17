
'use client';

import { useState } from 'react';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CITIES } from '@/lib/constants';
import type { Trip } from '@/lib/data';

interface SearchSectionProps {
  setTrips: (trips: Trip[]) => void;
  setLoading: (loading: boolean) => void;
  setHasSearched: (hasSearched: boolean) => void;
  loading: boolean;
}

export function SearchSection({ setTrips, setLoading, setHasSearched, loading }: SearchSectionProps) {
  const [origin, setOrigin] = useState<string>('');
  const [destination, setDestination] = useState<string>('');
  const [date, setDate] = useState<Date | undefined>(undefined);
  const firestore = useFirestore();

  const handleSearch = async () => {
    if (!firestore) return;
    setLoading(true);
    setHasSearched(true);
    
    const tripsRef = collection(firestore, 'trips');
    let q = query(tripsRef, where('status', '==', 'Planned'), orderBy('departureDate', 'asc'), limit(20));

    if (origin) {
        q = query(q, where('origin', '==', origin));
    }
    if (destination) {
        q = query(q, where('destination', '==', destination));
    }
    if (date) {
        const startOfDay = new Date(date.setHours(0, 0, 0, 0));
        const endOfDay = new Date(date.setHours(23, 59, 59, 999));
        q = query(q, where('departureDate', '>=', startOfDay), where('departureDate', '<=', endOfDay));
    }

    const querySnapshot = await getDocs(q);
    const results = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Trip[];
    setTrips(results);
    setLoading(false);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <Select onValueChange={setOrigin}>
          <SelectTrigger>
            <SelectValue placeholder="من أين؟" />
          </SelectTrigger>
          <SelectContent>
            {Object.values(CITIES).flatMap(country => country.cities).map(city => (
              <SelectItem key={city} value={city}>{city}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select onValueChange={setDestination}>
          <SelectTrigger>
            <SelectValue placeholder="إلى أين؟" />
          </SelectTrigger>
          <SelectContent>
            {Object.values(CITIES).flatMap(country => country.cities).map(city => (
              <SelectItem key={city} value={city}>{city}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant={"outline"}
              className={cn(
                "w-full justify-start text-right font-normal",
                !date && "text-slate-400"
              )}
            >
              <CalendarIcon className="ml-2 h-4 w-4" />
              {date ? format(date, "PPP", { locale: ar }) : <span>تاريخ السفر</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      <Button onClick={handleSearch} className="w-full" disabled={loading}>
        {loading ? <Loader2 className="animate-spin ml-2" /> : null}
        ابحث عن رحلة
      </Button>
    </div>
  );
}
