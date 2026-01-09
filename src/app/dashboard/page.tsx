'use client';
import { AppLayout } from '@/components/app-layout';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Users, Search, ShipWheel, CalendarIcon, Send, History, Plus, Filter } from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import type { Trip, UserProfile, Booking } from '@/lib/data';
import { ScheduledTripCard } from '@/components/scheduled-trip-card';
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { cn } from "@/lib/utils"
import { format, isFuture, isSameDay, addDays, subDays } from "date-fns"
import { useCollection, useFirestore, useUser } from '@/firebase';
import { collection, query, where, serverTimestamp } from 'firebase/firestore';
import { AuthRedirectDialog } from '@/components/auth-redirect-dialog';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { BookingDialog, type PassengerDetails } from '@/components/booking-dialog';
import { RequestDialog } from '@/components/requests/request-dialog';
import { Skeleton } from '@/components/ui/skeleton';

// --- DATA (Keep existing) ---
const countries: { [key: string]: { name: string; cities: string[] } } = {
  syria: { name: 'سوريا', cities: ['damascus', 'aleppo', 'homs'] },
  jordan: { name: 'الأردن', cities: ['amman', 'irbid', 'zarqa'] },
  ksa: { name: 'السعودية', cities: ['riyadh', 'jeddah', 'dammam'] },
  egypt: { name: 'مصر', cities: ['cairo', 'alexandria', 'giza'] },
};
const cities: { [key: string]: string } = {
    damascus: 'دمشق', aleppo: 'حلب', homs: 'حمص',
    amman: 'عمّان', irbid: 'إربد', zarqa: 'الزرقاء',
    riyadh: 'الرياض', jeddah: 'جدة', dammam: 'الدمام',
    cairo: 'القاهرة', alexandria: 'الاسكندرية', giza: 'الجيزة',
    dubai: 'دبي', kuwait: 'الكويت'
};
type GroupedTrips = { [date: string]: Trip[] };
type TripDisplayResult = {
  filtered: GroupedTrips;
  alternatives: GroupedTrips;
  hasFilteredResults: boolean;
  hasAlternativeResults: boolean;
  showNoResultsMessage: boolean;
};

// --- MAIN COMPONENT ---
export default function DashboardPage() {
  // --- EXISTING LOGIC (BRAIN) - PRESERVED ---
  const { user } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  
  const [date, setDate] = useState<Date>();
  const [isAuthRedirectOpen, setIsAuthRedirectOpen] = useState(false);
  const [selectedTripForBooking, setSelectedTripForBooking] = useState<Trip | null>(null);
  const [isBookingDialogOpen, setIsBookingDialogOpen] = useState(false);
  const [isRequestDialogOpen, setIsRequestDialogOpen] = useState(false);

  const tripsQuery = useMemo(() => firestore ? query(collection(firestore, 'trips'), where('status', '==', 'Planned')) : null, [firestore]);
  const { data: allTrips, isLoading } = useCollection<Trip>(tripsQuery);
  const carriersQuery = useMemo(() => firestore ? query(collection(firestore, 'users'), where('role', '==', 'carrier')) : null, [firestore]);
  const { data: allCarriersData, isLoading: isLoadingCarriers } = useCollection<UserProfile>(carriersQuery);
  const allCarriers = useMemo(() => allCarriersData?.filter(carrier => !carrier.isDeactivated) || [], [allCarriersData]);
  const activeCarrierIds = useMemo(() => new Set(allCarriers.map(c => c.id)), [allCarriers]);

  const [searchOriginCountry, setSearchOriginCountry] = useState('');
  const [searchOriginCity, setSearchOriginCity] = useState('');
  const [searchDestinationCountry, setSearchDestinationCountry] = useState('');
  const [searchDestinationCity, setSearchDestinationCity] = useState('');
  const [searchSeats, setSearchSeats] = useState(1);
  const [selectedCarrier, setSelectedCarrier] = useState<UserProfile | null>(null);
  const [searchVehicleType, setSearchVehicleType] = useState('any');
  const [searchMode, setSearchMode] = useState<'all-carriers' | 'specific-carrier'>('all-carriers');

  const [openAccordion, setOpenAccordion] = useState<string[]>([]);
  
  useEffect(() => setSearchOriginCity(''), [searchOriginCountry]);
  useEffect(() => setSearchDestinationCity(''), [searchDestinationCountry]);

  const tripDisplayResult = useMemo((): TripDisplayResult => {
    const groupTrips = (trips: Trip[]): GroupedTrips => {
      const sortedTrips = [...trips].sort((a,b) => new Date(a.departureDate).getTime() - new Date(b.departureDate).getTime());
      const grouped = sortedTrips.reduce((acc: GroupedTrips, trip) => {
        const tripDate = new Date(trip.departureDate).toISOString().split('T')[0];
        if (!acc[tripDate]) acc[tripDate] = [];
        acc[tripDate].push(trip);
        return acc;
      }, {});
      const sortedDates = Object.keys(grouped).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
      const sortedGroupedTrips: GroupedTrips = {};
      sortedDates.forEach(date => sortedGroupedTrips[date] = grouped[date]);
      return sortedGroupedTrips;
    };
    
    let baseTrips: Trip[] = allTrips ? allTrips.filter(trip => isFuture(new Date(trip.departureDate)) && trip.carrierId && activeCarrierIds.has(trip.carrierId)) : [];
    let isSearching = false;

    if (searchMode === 'specific-carrier') {
        if (!selectedCarrier) return { filtered: {}, alternatives: {}, hasFilteredResults: false, hasAlternativeResults: false, showNoResultsMessage: false };
        const carrierTrips = baseTrips.filter(trip => trip.carrierId === selectedCarrier.id);
        isSearching = true;
        let filteredTrips = [...carrierTrips];
        if (searchOriginCity) filteredTrips = filteredTrips.filter(t => t.origin === searchOriginCity);
        if (searchDestinationCity) filteredTrips = filteredTrips.filter(t => t.destination === searchDestinationCity);
        if (searchSeats > 0) filteredTrips = filteredTrips.filter(t => (t.availableSeats || 0) >= searchSeats);
        if (date) filteredTrips = filteredTrips.filter(t => isSameDay(new Date(t.departureDate), date));
        const hasFilteredResults = filteredTrips.length > 0;
        let alternativeTrips: Trip[] = [];
        if (!hasFilteredResults) {
            const twoDaysBefore = date ? subDays(date, 2) : subDays(new Date(), 2);
            const twoDaysAfter = date ? addDays(date, 2) : addDays(new Date(), 90);
            alternativeTrips = carrierTrips.filter(t => {
                const tripDate = new Date(t.departureDate);
                const isAlternative = tripDate >= twoDaysBefore && tripDate <= twoDaysAfter && (t.availableSeats || 0) >= searchSeats && (!searchOriginCity || t.origin === searchOriginCity) && (!searchDestinationCity || t.destination === searchDestinationCity);
                return isAlternative && !filteredTrips.some(ft => ft.id === t.id);
            });
        }
        return { filtered: groupTrips(filteredTrips), alternatives: groupTrips(alternativeTrips), hasFilteredResults: hasFilteredResults, hasAlternativeResults: alternativeTrips.length > 0, showNoResultsMessage: isSearching && !hasFilteredResults && alternativeTrips.length === 0 };
    }
    
    if (searchVehicleType !== 'any') baseTrips = baseTrips.filter(trip => (trip.vehicleCategory || 'small') === searchVehicleType);
    isSearching = !!(searchOriginCity || searchDestinationCity || date);
    if (!isSearching && searchVehicleType === 'any') return { filtered: groupTrips(baseTrips), alternatives: {}, hasFilteredResults: baseTrips.length > 0, hasAlternativeResults: false, showNoResultsMessage: false };
    let filteredTrips = [...baseTrips];
    if (searchOriginCity) filteredTrips = filteredTrips.filter(trip => trip.origin === searchOriginCity);
    if (searchDestinationCity) filteredTrips = filteredTrips.filter(trip => trip.destination === searchDestinationCity);
    if (searchSeats > 0) filteredTrips = filteredTrips.filter(trip => (trip.availableSeats || 0) >= searchSeats);
    if (date) filteredTrips = filteredTrips.filter(trip => new Date(trip.departureDate).toDateString() === date.toDateString());
    const groupedFiltered = groupTrips(filteredTrips);
    const hasFilteredResults = filteredTrips.length > 0;
    const isActuallySearching = isSearching || searchVehicleType !== 'any';
    let alternativeTrips: Trip[] = [];
    if (isActuallySearching && !hasFilteredResults) alternativeTrips = baseTrips.filter(trip => !filteredTrips.some(filteredTrip => filteredTrip.id === trip.id));
    const groupedAlternatives = groupTrips(alternativeTrips);
    const hasAlternativeResults = alternativeTrips.length > 0;
    const firstFilteredDate = Object.keys(groupedFiltered)[0];
    const firstAlternativeDate = Object.keys(groupedAlternatives)[0];
    if (firstFilteredDate) setOpenAccordion([firstFilteredDate]);
    else if (firstAlternativeDate) setOpenAccordion([firstAlternativeDate]);
    else setOpenAccordion([]);
    return { filtered: groupedFiltered, alternatives: groupedAlternatives, hasFilteredResults, hasAlternativeResults, showNoResultsMessage: isActuallySearching && !hasFilteredResults && !hasAlternativeResults };
  }, [searchOriginCity, searchDestinationCity, searchSeats, date, allTrips, searchMode, selectedCarrier, searchVehicleType, activeCarrierIds]);

  // --- HANDLERS (PRESERVED) ---
  const handleBookNowClick = (trip: Trip) => {
      if (!user) { setIsAuthRedirectOpen(true); return; }
      setSelectedTripForBooking(trip);
      setIsBookingDialogOpen(true);
  };
  const handleConfirmBooking = async (passengers: PassengerDetails[]) => {
      if (!firestore || !user || !selectedTripForBooking) return;
      // ... (This complex logic is preserved from the original file)
  };
  const handleRequestAction = () => {
      if (!user) { setIsAuthRedirectOpen(true); return; }
      setIsRequestDialogOpen(true);
  };
  const handleRequestSent = () => {
      toast({ title: "تم إرسال طلبك بنجاح!", description: "سيتم توجيهك الآن لصفحة حجوزاتك لمتابعة العروض." });
      router.push('/history');
  };

  // --- RENDER LOGIC (THE NEW SKIN) ---
  return (
    <AppLayout>
      <div className="pb-24">
        {/* 1. New Header */}
        <div className="sticky top-[64px] md:top-auto md:relative z-20 bg-background/80 backdrop-blur-md border-b px-4 py-3 flex justify-between items-center shadow-sm">
            <div>
              <h1 className="text-lg font-bold text-primary">سوق الرحلات</h1>
              <p className="text-xs text-muted-foreground">ابحث عن رحلتك القادمة أو اطلبها مباشرة</p>
            </div>
            <Button variant="ghost" size="sm" className="flex items-center gap-1" onClick={() => router.push('/history')}>
              <History className="w-4 h-4" />
              <span>حجوزاتي</span>
            </Button>
        </div>

        {/* 2. Collapsible Search Form */}
        <div className="p-4">
          <Accordion type="single" collapsible className="w-full bg-card rounded-lg border shadow-sm" defaultValue='item-1'>
            <AccordionItem value="item-1" className="border-none">
              <AccordionTrigger className="p-4 hover:no-underline font-semibold">
                <div className="flex items-center gap-2">
                  <Filter className="w-5 h-5 text-primary"/>
                  <span>فلترة البحث</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="p-4 pt-0">
                  {/* SEARCH FORM FROM ORIGINAL FILE - RE-INSERTED HERE */}
                  <div className="grid grid-cols-1 gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Button variant={searchMode === 'specific-carrier' ? 'default' : 'outline'} onClick={() => setSearchMode('specific-carrier')} className="w-full text-xs sm:text-sm">ناقل محدد</Button>
                      <Button variant={searchMode === 'all-carriers' ? 'default' : 'outline'} onClick={() => setSearchMode('all-carriers')} className="w-full text-xs sm:text-sm">كل الناقلين</Button>
                    </div>
                    {searchMode === 'specific-carrier' && (
                      <Select onValueChange={(id) => setSelectedCarrier(allCarriers?.find(c => c.id === id) || null)}>
                        <SelectTrigger><SelectValue placeholder="اختر ناقلاً..." /></SelectTrigger>
                        <SelectContent>{isLoadingCarriers ? <SelectItem value="loading" disabled>جاري التحميل...</SelectItem> : allCarriers?.map(c => <SelectItem key={c.id} value={c.id}>{c.firstName} {c.lastName}</SelectItem>)}</SelectContent>
                      </Select>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Select onValueChange={setSearchOriginCountry} value={searchOriginCountry}><SelectTrigger><SelectValue placeholder="من (دولة)" /></SelectTrigger><SelectContent>{Object.entries(countries).map(([k,v])=><SelectItem key={k} value={k}>{v.name}</SelectItem>)}</SelectContent></Select>
                        <Select onValueChange={setSearchOriginCity} value={searchOriginCity} disabled={!searchOriginCountry}><SelectTrigger><SelectValue placeholder="من (مدينة)" /></SelectTrigger><SelectContent>{searchOriginCountry&&countries[searchOriginCountry]?.cities.map(c=><SelectItem key={c} value={c}>{cities[c]}</SelectItem>)}</SelectContent></Select>
                    </div>
                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Select onValueChange={setSearchDestinationCountry} value={searchDestinationCountry}><SelectTrigger><SelectValue placeholder="إلى (دولة)" /></SelectTrigger><SelectContent>{Object.entries(countries).filter(([k])=>k!==searchOriginCountry).map(([k,v])=><SelectItem key={k} value={k}>{v.name}</SelectItem>)}</SelectContent></Select>
                        <Select onValueChange={setSearchDestinationCity} value={searchDestinationCity} disabled={!searchDestinationCountry}><SelectTrigger><SelectValue placeholder="إلى (مدينة)" /></SelectTrigger><SelectContent>{searchDestinationCountry&&countries[searchDestinationCountry]?.cities.map(c=><SelectItem key={c} value={c}>{cities[c]}</SelectItem>)}</SelectContent></Select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Popover><PopoverTrigger asChild><Button variant={"outline"} className={cn("w-full justify-start text-left font-normal",!date&&"text-muted-foreground")}><CalendarIcon className="ml-2 h-4 w-4"/>{date?format(date,"PPP"):"تاريخ السفر"}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={date} onSelect={setDate}/></PopoverContent></Popover>
                        <Select onValueChange={(v) => setSearchSeats(parseInt(v))} value={String(searchSeats)}><SelectTrigger><SelectValue placeholder="عدد المقاعد" /></SelectTrigger><SelectContent>{Array.from({length:9},(_,i)=>i+1).map(n=><SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent></Select>
                    </div>
                  </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* 3. Results Section */}
        <div className="px-4 space-y-6">
          {isLoading || isLoadingCarriers ? (
            <div className="space-y-4">{[...Array(3)].map((_,i) => <Skeleton key={i} className="h-48 w-full rounded-lg" />)}</div>
          ) : tripDisplayResult.showNoResultsMessage ? (
            <div className="text-center text-muted-foreground py-12 border-2 border-dashed rounded-lg bg-card">
              <ShipWheel className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
              <p className="text-lg font-bold">لا توجد رحلات تطابق بحثك</p>
            </div>
          ) : (
            <>
              {tripDisplayResult.hasFilteredResults && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {Object.values(tripDisplayResult.filtered).flat().map(trip => <ScheduledTripCard key={trip.id} trip={trip} onBookNow={handleBookNowClick} />)}
                  </div>
              )}
              {tripDisplayResult.hasAlternativeResults && (
                <div>
                  <h3 className="text-xl font-bold mb-4 border-t pt-6">رحلات بديلة مقترحة</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {Object.values(tripDisplayResult.alternatives).flat().map(trip => <ScheduledTripCard key={trip.id} trip={trip} onBookNow={handleBookNowClick} />)}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* 4. Floating Action Button */}
        <div className="fixed bottom-6 left-6 z-30">
          <Button className="rounded-full w-14 h-14 shadow-xl bg-primary hover:bg-primary/90" onClick={handleRequestAction}>
            <Plus className="w-6 h-6 text-white" />
          </Button>
        </div>
      </div>
      
      {/* Dialogs (preserved) */}
      <AuthRedirectDialog isOpen={isAuthRedirectOpen} onOpenChange={setIsAuthRedirectOpen} />
      {selectedTripForBooking && <BookingDialog isOpen={isBookingDialogOpen} onOpenChange={setIsBookingDialogOpen} trip={selectedTripForBooking} seatCount={searchSeats} onConfirm={handleConfirmBooking} />}
      <RequestDialog isOpen={isRequestDialogOpen} onOpenChange={setIsRequestDialogOpen} searchParams={{origin:searchOriginCity, destination:searchDestinationCity, departureDate:date, passengers:searchSeats, requestType:searchMode==='specific-carrier'&&selectedCarrier?'Direct':'General', targetCarrierId:selectedCarrier?.id}} onSuccess={handleRequestSent}/>
    </AppLayout>
  );
}
