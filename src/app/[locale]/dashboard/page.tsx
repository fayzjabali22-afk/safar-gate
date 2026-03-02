'use client';

import { useState, useMemo, useEffect } from 'react';
import { useUser, useFirestore, useCollection } from '@/firebase';
import { collection, query, where, documentId, limit } from 'firebase/firestore';
import { useRouter } from '@/i18n/routing';
import { useTranslations, useLocale } from 'next-intl';
import { Search, ShipWheel, Filter, Car, Bus, LayoutGrid, Calendar as CalendarIcon, Send, ChevronsUpDown, Check, PlaneTakeoff, PlaneLanding } from 'lucide-react';
import { ScheduledTripCard } from '@/components/scheduled-trip-card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from '@/components/ui/badge';
import { RequestDialog } from '@/components/requests/request-dialog';
import { AuthRedirectDialog } from '@/components/auth-redirect-dialog';
import { CITIES, getCityName } from '@/lib/constants';
import type { Trip, UserProfile, CarrierTier } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';
import { ToastAction } from "@/components/ui/toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarPicker } from "@/components/ui/calendar"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { format, parseISO, isValid } from 'date-fns';
import { arSA, enUS } from 'date-fns/locale';
import { Label } from '@/components/ui/label';
import { AppLayout } from '@/components/app-layout';
import { useSearchParams } from 'next/navigation';
import { useUserProfile } from '@/hooks/use-user-profile';

type TripDisplayResult = {
  filtered: Trip[];
  showNoResultsMessage: boolean;
};

/**
 * @page DashboardPage
 * @description ARTERIAL SYNC VERSION [SC-537]
 * Ensures full state survival via URL parameters to prevent context loss.
 */
export default function DashboardPage() {
  const { user, isUserLoading } = useUser();
  const { isEngaged, isLoading: isProfileLoading } = useUserProfile();
  const firestore = useFirestore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const t = useTranslations('dashboard');
  const locale = useLocale();
  
  const [sessionNowISO] = useState(new Date().toISOString());

  // 1. Arterial State Initialization (From URL Artery)
  const [searchOriginCountry, setSearchOriginCountry] = useState(searchParams.get('oc') || '');
  const [searchOriginCity, setSearchOriginCity] = useState(searchParams.get('o') || '');
  const [searchDestinationCountry, setSearchDestinationCountry] = useState(searchParams.get('dc') || '');
  const [searchDestinationCity, setSearchDestinationCity] = useState(searchParams.get('d') || '');
  const [searchDate, setSearchDate] = useState<Date | undefined>(() => {
    const dt = searchParams.get('dt');
    if (!dt) return undefined;
    const parsed = parseISO(dt);
    return isValid(parsed) ? parsed : undefined;
  });
  const [searchSeats, setSearchSeats] = useState(parseInt(searchParams.get('s') || '1'));
  const [searchVehicleType, setSearchVehicleType] = useState<'any' | 'small' | 'bus'>(
    (searchParams.get('v') as any) || 'any'
  );

  // 2. Arterial Heartbeat: Sync state to URL without reload
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchOriginCountry) params.set('oc', searchOriginCountry);
    if (searchOriginCity) params.set('o', searchOriginCity);
    if (searchDestinationCountry) params.set('dc', searchDestinationCountry);
    if (searchDestinationCity) params.set('d', searchDestinationCity);
    if (searchDate) params.set('dt', searchDate.toISOString().split('T')[0]);
    if (searchSeats > 1) params.set('s', searchSeats.toString());
    if (searchVehicleType !== 'any') params.set('v', searchVehicleType);
    
    const queryString = params.toString();
    const currentPath = window.location.pathname;
    const newUrl = queryString ? `${currentPath}?${queryString}` : currentPath;
    
    // Smooth replace to avoid session fragmentation
    window.history.replaceState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
  }, [searchOriginCountry, searchOriginCity, searchDestinationCountry, searchDestinationCity, searchDate, searchSeats, searchVehicleType]);

  // 3. Pulse Enforcement: Redirect if engaged
  useEffect(() => {
    if (!isProfileLoading && isEngaged) {
      router.replace('/history');
    }
  }, [isEngaged, isProfileLoading, router]);

  const [searchMode, setSearchMode] = useState<'all-carriers' | 'specific-carrier'>('all-carriers');
  const [selectedCarrier, setSelectedCarrier] = useState<UserProfile | null>(null);
  const [rescueMode, setRescueMode] = useState<'none' | 'time' | 'location'>('none');
  const [openOrigin, setOpenOrigin] = useState(false);
  const [openDest, setOpenDest] = useState(false);
  const [openCarrier, setOpenCarrier] = useState(false);
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const [isAuthRedirectOpen, setIsAuthRedirectOpen] = useState(false);

  // 4. Cloud Logic: Filtering Engine
  const tripsQuery = useMemo(() => {
    if (!firestore) return null;
    let constraints: any[] = [where('status', '==', 'Planned')];

    if (rescueMode === 'time' && searchDate) {
      const startOfDay = new Date(searchDate); startOfDay.setHours(0, 0, 0, 0);
      const endOfRange = new Date(searchDate); endOfRange.setDate(endOfRange.getDate() + 3); endOfRange.setHours(23, 59, 59, 999);
      constraints.push(where('departureDate', '>=', startOfDay.toISOString()));
      constraints.push(where('departureDate', '<=', endOfRange.toISOString()));
      if (searchDestinationCity) constraints.push(where('destination', '==', searchDestinationCity));
    } else if (rescueMode === 'location' && searchDestinationCity) {
      const targetCountryKey = Object.keys(CITIES).find(key => (CITIES as any)[key]?.cities.includes(searchDestinationCity));
      if (targetCountryKey) {
        constraints.push(where('destination', 'in', (CITIES as any)[targetCountryKey].cities.slice(0, 10)));
        if (searchDate) {
          const start = new Date(searchDate); start.setHours(0,0,0,0);
          const end = new Date(searchDate); end.setHours(23,59,59,999);
          constraints.push(where('departureDate', '>=', start.toISOString()));
          constraints.push(where('departureDate', '<=', end.toISOString()));
        }
      }
    } else {
      if (searchDate) {
        const start = new Date(searchDate); start.setHours(0,0,0,0);
        const end = new Date(searchDate); end.setHours(23,59,59,999);
        constraints.push(where('departureDate', '>=', start.toISOString()));
        constraints.push(where('departureDate', '<=', end.toISOString()));
      } else {
        constraints.push(where('departureDate', '>=', sessionNowISO));
      }
      if (searchDestinationCity) constraints.push(where('destination', '==', searchDestinationCity));
      if (searchVehicleType !== 'any') constraints.push(where('vehicleCategory', '==', searchVehicleType));
    }

    if (searchOriginCity) constraints.push(where('origin', '==', searchOriginCity));
    if (searchSeats > 1) constraints.push(where('availableSeats', '>=', searchSeats));
    if (searchMode === 'specific-carrier' && selectedCarrier) constraints.push(where('carrierId', '==', selectedCarrier.id));

    return query(collection(firestore, 'trips'), ...constraints, limit(10));
  }, [firestore, searchOriginCity, searchDestinationCity, searchDate, searchVehicleType, searchMode, selectedCarrier, searchSeats, rescueMode, sessionNowISO]);

  const { data: allTrips, isLoading: isLoadingTrips } = useCollection<Trip>(tripsQuery);

  const carriersQuery = useMemo(() => {
    if (!firestore || searchMode !== 'specific-carrier') return null;
    return query(collection(firestore, 'users'), where('role', '==', 'carrier'));
  }, [firestore, searchMode]);

  const { data: allCarriersData, isLoading: isLoadingCarriers } = useCollection<UserProfile>(carriersQuery);
  const allCarriers = useMemo(() => allCarriersData?.filter(carrier => !carrier.isDeactivated) || [], [allCarriersData]);

  useEffect(() => { if (!isUserLoading && !user) router.replace('/login'); }, [user, isUserLoading, router]);
  useEffect(() => { setRescueMode('none'); }, [searchOriginCity, searchDestinationCity, searchDate, searchVehicleType]);
  
  const tripDisplayResult = useMemo((): TripDisplayResult => {
    const isSearching = !!(searchOriginCity || searchDestinationCity || searchDate || (searchMode === 'specific-carrier' && selectedCarrier));
    return { filtered: allTrips || [], showNoResultsMessage: isSearching && (!allTrips || allTrips.length === 0) };
  }, [allTrips, searchOriginCity, searchDestinationCity, searchDate, searchMode, selectedCarrier]);

  const sortedTrips = useMemo(() => {
    if (!tripDisplayResult?.filtered) return [];
    return [...tripDisplayResult.filtered].sort((a, b) => new Date(a.departureDate).getTime() - new Date(b.departureDate).getTime());
  }, [tripDisplayResult.filtered]);

  const handleRequestAction = () => {
    if (!user) { setIsAuthRedirectOpen(true); return; }
    setIsRequestOpen(true);
  };

  const isLoadingScreen = isUserLoading || isProfileLoading;
  if (isLoadingScreen) return <AppLayout><div className="flex h-[70vh] items-center justify-center animate-pulse">{t('securingPath')}</div></AppLayout>;

  const dateLocale = locale === 'ar' ? arSA : enUS;

  return (
    <AppLayout>
      <div className="space-y-4">
        <Accordion type="single" collapsible className="w-full bg-card rounded-lg border shadow-sm" defaultValue={!tripDisplayResult.filtered?.length ? 'search-filter' : undefined}>
          <AccordionItem value="search-filter" className="border-none">
            <AccordionTrigger className="p-4 hover:no-underline font-semibold text-sm">
              <div className="flex items-center gap-2"><Filter className="w-4 h-4 text-primary"/><span>{t('searchFilter')}</span></div>
              {(searchOriginCity || searchDestinationCity) && (<Badge variant="secondary" className="mr-auto text-[10px] font-normal">{getCityName(searchOriginCity, locale) || t('all')} <span className="mx-1">→</span> {getCityName(searchDestinationCity, locale) || t('all')}</Badge>)}
            </AccordionTrigger>
            <AccordionContent className="p-4 pt-0 border-t">
              <div className="grid grid-cols-1 gap-4 pt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-muted-foreground flex items-center gap-2"><PlaneTakeoff className="h-4 w-4 text-primary" /> {t('fromCountry')}</Label>
                    <Popover open={openOrigin} onOpenChange={setOpenOrigin}>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-between h-12 bg-card/50 border-muted">
                          {searchOriginCountry ? CITIES[searchOriginCountry as keyof typeof CITIES].name : t('selectOriginCountry')}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[300px] p-0" align="start">
                        <Command>
                          <CommandInput placeholder={t('searchCountry')} />
                          <CommandEmpty>{t('noCountryFound')}</CommandEmpty>
                          <CommandGroup>
                            <CommandList>
                              {Object.entries(CITIES).map(([key, { name }]) => (
                                <CommandItem key={key} value={name} onSelect={() => { setSearchOriginCountry(key); setSearchOriginCity(""); setOpenOrigin(false); }}>
                                  <Check className={cn("mr-2 h-4 w-4", searchOriginCountry === key ? "opacity-100" : "opacity-0")} />
                                  {name}
                                </CommandItem>
                              ))}
                            </CommandList>
                          </CommandGroup>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="space-y-2">
                    <Label className="opacity-0">.</Label>
                    <Select onValueChange={setSearchOriginCity} value={searchOriginCity} disabled={!searchOriginCountry}>
                      <SelectTrigger className="h-12 bg-card/50 border-muted"><SelectValue placeholder={t('fromCity')} /></SelectTrigger>
                      <SelectContent>
                        {searchOriginCountry && (CITIES as any)[searchOriginCountry]?.cities.map((c: string) => (
                          <SelectItem key={c} value={c}>{getCityName(c, locale)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-muted-foreground flex items-center gap-2"><PlaneLanding className="h-4 w-4 text-primary" /> {t('toCountry')}</Label>
                    <Popover open={openDest} onOpenChange={setOpenDest}>
                      <PopoverTrigger asChild>
                        <Button variant="outline" disabled={!searchOriginCountry} className="w-full justify-between h-12 bg-card/50 border-muted">
                          {searchDestinationCountry ? CITIES[searchDestinationCountry as keyof typeof CITIES]?.name : t('selectDestCountry')}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[300px] p-0" align="start">
                        <Command>
                          <CommandInput placeholder={t('searchCountry')} />
                          <CommandEmpty>{t('noDestAvailable')}</CommandEmpty>
                          <CommandGroup>
                            <CommandList>
                              {Object.entries(CITIES).filter(([key]) => key !== searchOriginCountry).map(([key, { name }]) => (
                                <CommandItem key={key} value={name} onSelect={() => { setSearchDestinationCountry(key); setSearchDestinationCity(""); setOpenDest(false); }}>
                                  <Check className={cn("mr-2 h-4 w-4", searchDestinationCountry === key ? "opacity-100" : "opacity-0")} />
                                  {name}
                                </CommandItem>
                              ))}
                            </CommandList>
                          </CommandGroup>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="space-y-2">
                    <Label className="opacity-0">.</Label>
                    <Select onValueChange={setSearchDestinationCity} value={searchDestinationCity} disabled={!searchDestinationCountry}>
                      <SelectTrigger className="h-12 bg-card/50 border-muted"><SelectValue placeholder={t('toCity')} /></SelectTrigger>
                      <SelectContent>
                        {searchDestinationCountry && (CITIES as any)[searchDestinationCountry]?.cities.map((c: string) => (
                          <SelectItem key={c} value={c}>{getCityName(c, locale)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn("w-full justify-start text-left h-12 bg-card/50", !searchDate && "text-muted-foreground")}>
                        <CalendarIcon className="ml-2 h-4 w-4" />
                        {searchDate ? format(searchDate, "PPP", { locale: dateLocale }) : t('travelDate')}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start"><CalendarPicker mode="single" selected={searchDate} onSelect={setSearchDate} locale={dateLocale} /></PopoverContent>
                  </Popover>
                  <Select onValueChange={(v) => setSearchSeats(parseInt(v))} value={String(searchSeats)}>
                    <SelectTrigger className="h-12 bg-card/50"><SelectValue placeholder={t('seatCount')} /></SelectTrigger>
                    <SelectContent>{[1,2,3,4,5,6,7,8].map(n => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        <div className="space-y-6">
          {isLoadingTrips ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{[1,2,3].map(i => <Skeleton key={i} className="h-48 w-full rounded-lg" />)}</div>
          ) : tripDisplayResult.showNoResultsMessage ? (
            <div className="flex flex-col items-center justify-center text-center py-10 px-4 border-2 border-dashed rounded-lg bg-secondary/5">
              <ShipWheel className="h-10 w-10 text-primary/40 mb-4" />
              <h3 className="text-lg font-bold mb-2">{t('noTripsExact')}</h3>
              <p className="text-xs text-muted-foreground mb-6 max-w-xs">{t('tryFlexible')}</p>
              <Button onClick={handleRequestAction} className="gap-2"><Send className="h-4 w-4" /> {t('createSpecialRequest')}</Button>
            </div>
          ) : sortedTrips.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center border-2 border-dashed rounded-lg">
              <PlaneTakeoff className="h-12 w-12 opacity-20 mb-4" />
              <h3 className="font-bold text-xl">{t('marketWaiting')}</h3>
              <p className="text-sm text-muted-foreground mb-6">{t('noScheduledTrips')}</p>
              <Button size="lg" onClick={handleRequestAction}>{t('createFirstRequest')}</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
              {sortedTrips.map(trip => <ScheduledTripCard key={trip.id} trip={trip} />)}
            </div>
          )}
        </div>
      </div>

      <AuthRedirectDialog isOpen={isAuthRedirectOpen} onOpenChange={setIsAuthRedirectOpen} />
      <RequestDialog 
        isOpen={isRequestOpen} 
        onOpenChange={setIsRequestOpen} 
        searchParams={{
          origin: searchOriginCity, 
          destination: searchDestinationCity, 
          departureDate: searchDate, 
          passengers: searchSeats, 
          requestType: 'General'
        }} 
        onSuccess={() => router.push('/history')}
      />
    </AppLayout>
  );
}
