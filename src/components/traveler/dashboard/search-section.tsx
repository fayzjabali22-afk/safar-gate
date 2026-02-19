
'use client';

import { useState } from 'react';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { arSA } from 'date-fns/locale';
import { CalendarIcon, Loader2, MapPin, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CITIES, getCityName } from '@/lib/constants';
import type { Trip } from '@/lib/data';

interface SearchSectionProps {
  setTrips: (trips: Trip[]) => void;
  setLoading: (loading: boolean) => void;
  setHasSearched: (hasSearched: boolean) => void;
  loading: boolean;
  onSearchExecuted?: (params: { origin: string, destination: string, departureDate: Date, passengers: number }) => void;
}

export function SearchSection({ setTrips, setLoading, setHasSearched, loading, onSearchExecuted }: SearchSectionProps) {
  const [origin, setOrigin] = useState<string>('');
  const [destination, setDestination] = useState<string>('');
  const [date, setDate] = useState<Date | undefined>(new Date());
  const firestore = useFirestore();

  const handleSearch = async () => {
    if (!firestore) return;
    setLoading(true);
    setHasSearched(true);
    
    if (onSearchExecuted && date) {
        onSearchExecuted({ origin, destination, departureDate: date, passengers: 1 });
    }

    const tripsRef = collection(firestore, 'trips');
    let q = query(tripsRef, where('status', '==', 'Planned'), orderBy('departureDate', 'asc'), limit(50));

    if (origin) {
        q = query(q, where('origin', '==', origin.toLowerCase()));
    }
    if (destination) {
        q = query(q, where('destination', '==', destination.toLowerCase()));
    }

    try {
        const querySnapshot = await getDocs(q);
        let results = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Trip[];
        
        // Manual date filtering for precision if needed, or rely on orderBy
        if (date) {
            const searchDateStr = date.toISOString().split('T')[0];
            results = results.filter(t => t.departureDate.startsWith(searchDateStr));
        }

        setTrips(results);
    } catch (err) {
        console.error("Search Error:", err);
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="bg-card rounded-[2rem] shadow-xl border border-primary/10 p-6 space-y-4">
      <div className="grid grid-cols-1 gap-3">
        <div className="flex items-center gap-3 bg-muted/30 p-3 rounded-2xl border border-primary/5">
            <MapPin className="h-5 w-5 text-primary" />
            <Select onValueChange={setOrigin}>
              <SelectTrigger className="border-0 bg-transparent focus:ring-0 h-auto p-0 text-sm font-bold">
                <SelectValue placeholder="من أين تنطلق؟" />
              </SelectTrigger>
              <SelectContent>
                {Object.values(CITIES).flatMap(country => country.cities).map(city => (
                  <SelectItem key={city} value={city}>{getCityName(city)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
        </div>

        <div className="flex items-center gap-3 bg-muted/30 p-3 rounded-2xl border border-primary/5">
            <MapPin className="h-5 w-5 text-accent" />
            <Select onValueChange={setDestination}>
              <SelectTrigger className="border-0 bg-transparent focus:ring-0 h-auto p-0 text-sm font-bold">
                <SelectValue placeholder="إلى أين الوجهة؟" />
              </SelectTrigger>
              <SelectContent>
                {Object.values(CITIES).flatMap(country => country.cities).map(city => (
                  <SelectItem key={city} value={city}>{getCityName(city)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
        </div>

        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant={"outline"}
              className={cn(
                "w-full h-14 justify-start text-right font-bold rounded-2xl bg-muted/30 border-primary/5",
                !date && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="ml-2 h-5 w-5 text-primary" />
              {date ? format(date, "PPP", { locale: arSA }) : <span>تاريخ السفر</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="center">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      <Button 
        onClick={handleSearch} 
        className="w-full h-14 rounded-2xl text-lg font-black shadow-lg shadow-primary/20 transition-all active:scale-95" 
        disabled={loading || !origin || !destination}
      >
        {loading ? <Loader2 className="animate-spin ml-2 h-5 w-5" /> : <Search className="ml-2 h-5 w-5" />}
        رادار البحث عن رحلة
      </Button>
    </div>
  );
}
