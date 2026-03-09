'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, limit } from 'firebase/firestore';
import { useRouter } from '@/i18n/routing';
import { useTranslations, useLocale } from 'next-intl';
import { Filter, Calendar as CalendarIcon, Send, ChevronsUpDown, Check, PlaneTakeoff, PlaneLanding, ShieldAlert, ShipWheel } from 'lucide-react';
import { ScheduledTripCard } from '@/components/scheduled-trip-card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { RequestDialog } from '@/components/requests/request-dialog';
import { AuthRedirectDialog } from '@/components/auth-redirect-dialog';
import { getCityName, COUNTRY_CODE_MAP } from '@/lib/constants';
import type { Trip } from '@/lib/data';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarPicker } from "@/components/ui/calendar"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { parseISO, isValid, format } from 'date-fns';
import { arSA, enUS } from 'date-fns/locale';
import { Label } from '@/components/ui/label';
import { AppLayout } from '@/components/app-layout';
import { useSearchParams } from 'next/navigation';
import { useUserProfile } from '@/hooks/use-user-profile';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { useCountryPricing } from '@/hooks/use-country-pricing';
import { useActiveMarkets } from '@/hooks/use-active-markets';

/**
 * @page DashboardPage
 * @description THE REINFORCED SEARCH CENTER (DIAMOND STERILIZED - SC-806 V5.4)
 * [SC-806 V5.4]: Enforced Reflective Artery Pattern to prevent State Loss on refresh.
 * Protocol 16: Sterilized. Protocol 88: Zero Redundant Reads.
 */
export default function DashboardPage() {
  const { user, isUserLoading } = useUser();
  const { profile, isEngaged, isLoading: isProfileLoading } = useUserProfile();
  const firestore = useFirestore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations('dashboard');
  const locale = useLocale();
  
  const [sessionNowISO, setSessionNowISO] = useState<string | null>(null);
  const { activeMarkets, isLoading: isLoadingMarkets } = useActiveMarkets();

  useEffect(() => {
    setSessionNowISO(new Date().toISOString());
  }, []);

  const countryCode = useMemo(() => {
    if (!profile?.operatingCountry) return 'JO';
    return COUNTRY_CODE_MAP[profile.operatingCountry] || 'JO';
  }, [profile?.operatingCountry]);

  const { rule: marketRule, loading: marketLoading } = useCountryPricing(countryCode);

  useEffect(() => {
    if (!isProfileLoading && isEngaged) {
      router.replace('/history');
    }
  }, [isEngaged, isProfileLoading, router]);

  // [SC-806 V5.4] ARTERIAL SYNC: Reflecting URL state to local search state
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

  // [SC-806 V5.4] REFLECTIVE ARTERY EFFECT: Sync search state back to URL for persistence
  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (searchOriginCountry) params.set('oc', searchOriginCountry); else params.delete('oc');
    if (searchOriginCity) params.set('o', searchOriginCity); else params.delete('o');
    if (searchDestinationCountry) params.set('dc', searchDestinationCountry); else params.delete('dc');
    if (searchDestinationCity) params.set('d', searchDestinationCity); else params.delete('d');
    if (searchDate) params.set('dt', searchDate.toISOString().split('T')[0]); else params.delete('dt');
    if (searchSeats > 1) params.set('s', searchSeats.toString()); else params.delete('s');
    if (searchVehicleType !== 'any') params.set('v', searchVehicleType); else params.delete('v');
    
    const queryString = params.toString();
    const currentPath = window.location.pathname;
    const newUrl = queryString ? `${currentPath}?${queryString}` : currentPath;
    
    // [PROTOCOL 88]: Replace state without triggering navigation ripple
    if (typeof window !== 'undefined' && window.location.search !== `?${queryString}`) {
        window.history.replaceState({ ...window.history.state }, '', newUrl);
    }
  }, [searchOriginCountry, searchOriginCity, searchDestinationCountry, searchDestinationCity, searchDate, searchSeats, searchVehicleType, searchParams]);

  const [openOrigin, setOpenOrigin] = useState(false);
  const [openDest, setOpenDest] = useState(false);
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const [isAuthRedirectOpen, setIsAuthRedirectOpen] = useState(false);

  const handleOriginSelect = useCallback((mId: string) => {
    setSearchOriginCountry(mId); 
    setSearchOriginCity(""); 
    setOpenOrigin(false);
  }, []);

  const handleDestSelect = useCallback((mId: string) => {
    setSearchDestinationCountry(mId); 
    setSearchDestinationCity(""); 
    setOpenDest(false);
  }, []);

  const tripsQuery = useMemoFirebase(() => {
    if (!firestore || !sessionNowISO) return null;
    let constraints: any[] = [where('status', '==', 'Planned')];

    if (searchDate) {
      const start = new Date(searchDate); start.setHours(0,0,0,0);
      const end = new Date(searchDate); end.setHours(23,59,59,999);
      constraints.push(where('departureDate', '>=', start.toISOString()));
      constraints.push(where('departureDate', '<=', end.toISOString()));
    } else {
      constraints.push(where('departureDate', '>=', sessionNowISO));
    }

    if (searchOriginCity) constraints.push(where('origin', '==', searchOriginCity));
    if (searchDestinationCity) constraints.push(where('destination', '==', searchDestinationCity));
    if (searchSeats > 1) constraints.push(where('availableSeats', '>=', searchSeats));
    if (searchVehicleType !== 'any') constraints.push(where('vehicleCategory', '==', searchVehicleType));

    return query(collection(firestore, 'trips'), ...constraints, limit(10));
  }, [firestore, searchOriginCity, searchDestinationCity, searchDate, searchVehicleType, searchSeats, sessionNowISO]);

  const { data: allTrips, isLoading: isLoadingTrips } = useCollection<Trip>(tripsQuery);

  const sortedTrips = useMemo(() => {
    if (!allTrips) return [];
    return [...allTrips].sort((a, b) => new Date(a.departureDate).getTime() - new Date(b.departureDate).getTime());
  }, [allTrips]);

  const isInitialLoading = isUserLoading || isProfileLoading || !sessionNowISO || marketLoading || isLoadingMarkets;
  
  if (isInitialLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <Skeleton className="h-12 w-12 rounded-full mx-auto" />
          <p className="text-muted-foreground animate-pulse">{t('securingPath')}</p>
        </div>
      </div>
    );
  }

  if (marketRule && !marketRule.isActive) {
    return (
        <AppLayout profile={profile} user={user}>
            <div className="flex flex-col items-center justify-center min-h-[70vh] text-center p-8 space-y-6 animate-in fade-in zoom-in duration-700 bg-card rounded-2xl border border-destructive/20">
                <div className="p-6 bg-destructive/10 rounded-full border border-destructive/20">
                    <ShieldAlert className="h-24 w-24 text-destructive animate-pulse" />
                </div>
                <div>
                    <h2 className="text-3xl font-black text-foreground mb-3">القطاع مغلق مؤقتاً</h2>
                    <p className="text-muted-foreground font-bold max-w-md mx-auto leading-relaxed">
                        هذا القطاع الجغرافي ({marketRule.countryName}) يخضع للصيانة السيادية حالياً بناءً على أوامر الإدارة العليا. نعتذر عن استقبال الحجوزات في الوقت الحالي، وسنعود قريباً.
                    </p>
                </div>
                <Button variant="outline" onClick={() => router.push('/')}>العودة للرئيسية</Button>
            </div>
        </AppLayout>
    );
  }

  return (
    <AppLayout profile={profile} user={user}>
      <div className="space-y-4">
        <Accordion type="single" collapsible className="w-full bg-card rounded-lg border shadow-sm" defaultValue={!sortedTrips.length ? 'search-filter' : undefined}>
          <AccordionItem value="search-filter" className="border-none">
            <AccordionTrigger className="p-4 hover:no-underline font-semibold text-sm">
              <div className="flex items-center gap-2"><Filter className="w-4 h-4 text-primary"/><span>{t('searchFilter')}</span></div>
            </AccordionTrigger>
            <AccordionContent className="p-4 pt-0 border-t">
              <div className="grid grid-cols-1 gap-4 pt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-muted-foreground flex items-center gap-2"><PlaneTakeoff className="h-4 w-4 text-primary" /> {t('fromCountry')}</Label>
                    <Popover open={openOrigin} onOpenChange={setOpenOrigin}>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-between h-12 bg-card/50 border-muted">
                          {searchOriginCountry ? (activeMarkets.find(m => m.id === searchOriginCountry)?.name || searchOriginCountry) : t('selectOriginCountry')}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[300px] p-0" align="start">
                        <Command>
                          <CommandInput placeholder={t('searchCountry')} />
                          <CommandEmpty>{t('noCountryFound')}</CommandEmpty>
                          <CommandGroup>
                            <CommandList>
                              {activeMarkets.map((market) => (
                                <CommandItem key={market.id} value={market.name} onSelect={() => handleOriginSelect(market.id)}>
                                  <Check className={cn("mr-2 h-4 w-4", searchOriginCountry === market.id ? "opacity-100" : "opacity-0")} />
                                  {market.name}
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
                        {searchOriginCountry && activeMarkets.find(m => m.id === searchOriginCountry)?.cities.map((c: string) => (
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
                          {searchDestinationCountry ? (activeMarkets.find(m => m.id === searchDestinationCountry)?.name || searchDestinationCountry) : t('selectDestCountry')}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[300px] p-0" align="start">
                        <Command>
                          <CommandInput placeholder={t('searchCountry')} />
                          <CommandEmpty>{t('noDestAvailable')}</CommandEmpty>
                          <CommandGroup>
                            <CommandList>
                              {activeMarkets.filter(m => m.id !== searchOriginCountry).map((market) => (
                                <CommandItem key={market.id} value={market.name} onSelect={() => handleDestSelect(market.id)}>
                                  <Check className={cn("mr-2 h-4 w-4", searchDestinationCountry === market.id ? "opacity-100" : "opacity-0")} />
                                  {market.name}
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
                        {searchDestinationCountry && activeMarkets.find(m => m.id === searchDestinationCountry)?.cities.map((c: string) => (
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
                        {searchDate ? format(searchDate, "PPP", { locale: locale === 'ar' ? arSA : enUS }) : t('travelDate')}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start"><CalendarPicker mode="single" selected={searchDate} onSelect={setSearchDate} locale={locale === 'ar' ? arSA : enUS} /></PopoverContent>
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
          <LocalErrorBoundary fallbackTitle="تعثر عرض الرحلات المتاحة">
            {isLoadingTrips ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{[1,2,3].map(i => <Skeleton key={i} className="h-48 w-full rounded-lg" />)}</div>
            ) : sortedTrips.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center py-10 px-4 border-2 border-dashed rounded-lg bg-secondary/5">
                <ShipWheel className="h-10 w-10 text-primary/40 mb-4" />
                <h3 className="text-lg font-bold mb-2">{t('noScheduledTrips')}</h3>
                <Button onClick={() => user ? setIsRequestOpen(true) : setIsAuthRedirectOpen(true)} className="gap-2"><Send className="h-4 w-4" /> {t('createSpecialRequest')}</Button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-2">
                {sortedTrips.map(trip => <ScheduledTripCard key={trip.id} trip={trip} />)}
                </div>
            )}
          </LocalErrorBoundary>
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
