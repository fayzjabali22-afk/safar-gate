'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, limit } from 'firebase/firestore';
import { useRouter } from '@/i18n/routing';
import { useTranslations, useLocale } from 'next-intl';
import { Filter, Calendar as CalendarIcon, Send, ChevronsUpDown, Check, PlaneTakeoff, PlaneLanding, ShieldAlert, ShipWheel, ChevronDown, ChevronUp, User, Car } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Timestamp } from 'firebase/firestore';
// import { EmailConfirmDialog } from '@/components/booking/email-confirm-dialog';
/**
 * @page DashboardPage
 * @description THE REINFORCED SEARCH CENTER (DIAMOND STERILIZED - SC-806 V5.8)
 * [SC-806 V5.8]: Sterilized Time Core to prevent Hydration errors.
 */
export default function DashboardPage() {
  const { user, isUserLoading } = useUser();
  const { profile, isEngaged, isLoading: isProfileLoading } = useUserProfile();
  const firestore = useFirestore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations('dashboard');
  const locale = useLocale();
  const [showToastOnRequest, setShowToastOnRequest] = useState(false);
  //new
  const [visibleCount, setVisibleCount] = useState(10);
  const [searchCarrierName, setSearchCarrierName] = useState('');
  // [SC-806 V5.8] Time Core Sterilization: Defer 'now' to effect
  const [sessionNowISO, setSessionNowISO] = useState<string | null>(null);
  // const [sessionNow, setSessionNow] = useState<Timestamp | null>(null);

  const { activeMarkets, isLoading: isLoadingMarkets } = useActiveMarkets();

  useEffect(() => {
    setSessionNowISO(new Date().toISOString());
  }, []);
  // useEffect(() => {
  //   setSessionNow(Timestamp.fromDate(new Date()));
  // }, []);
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

  const [searchOriginCountry, setSearchOriginCountry] = useState(searchParams.get('oc') || '');
  const [searchOriginCity, setSearchOriginCity] = useState(searchParams.get('o') || '');
  const [accordionValue, setAccordionValue] = useState<string | undefined>(undefined);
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
    return query(
      collection(firestore, 'trips'),
      where('status', 'in', ['Planned', 'Has_Offers', 'Negotiating']),
      where('departureDate', '>=', sessionNowISO), // ✅ Timestamp >= Timestamp
      limit(200),
    );
  }, [firestore, sessionNowISO]);
  // 2. الـ data تاني
  const { data: allTrips, isLoading: isLoadingTrips } = useCollection<Trip>(tripsQuery);
  // console.log("ALL TRIPS:", allTrips?.map(t => ({ id: t.id, status: t.status, departureDate: t.departureDate })));

  console.log("ALL TRIPS:", allTrips?.map(t => ({ id: t.id, status: t.status, departureDate: t.departureDate })));
  console.log("QUERY:", tripsQuery);
  console.log("IS LOADING:", isLoadingTrips);
  // 3. الـ filter تالت
  const sortedTrips = useMemo(() => {
    if (!allTrips) return [];
    let filtered = [...allTrips];
    filtered = filtered.filter(t => (t.availableSeats || 0) > 0);
    if (searchDate) {
      const start = new Date(searchDate); start.setHours(0, 0, 0, 0);
      const end = new Date(searchDate); end.setHours(23, 59, 59, 999);
      filtered = filtered.filter(t => {
        const raw = t.departureDate as any;
        const d = raw?.toDate ? raw.toDate() : new Date(raw);
        if (isNaN(d.getTime())) return false;
        return d >= start && d <= end;
      });
    }
    if (searchCarrierName.trim()) {
      filtered = filtered.filter(t =>
        t.carrierName?.toLowerCase().includes(searchCarrierName.toLowerCase())
      );
    }
    if (searchOriginCity) filtered = filtered.filter(t => t.origin === searchOriginCity);
    if (searchDestinationCity) filtered = filtered.filter(t => t.destination === searchDestinationCity);
    if (searchSeats > 1) filtered = filtered.filter(t => (t.availableSeats || 0) >= searchSeats);
    if (searchVehicleType !== 'any') filtered = filtered.filter(t => t.vehicleCategory === searchVehicleType);
    return filtered.sort((a, b) => new Date(a.departureDate).getTime() - new Date(b.departureDate).getTime());
  }, [allTrips, searchDate, searchOriginCity, searchDestinationCity, searchSeats, searchVehicleType, searchCarrierName]);


  const isInitialLoading = isUserLoading || isProfileLoading || !sessionNowISO || marketLoading || isLoadingMarkets;
  //صفحه ال loading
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
        <Accordion type="single" collapsible value={accordionValue}
          onValueChange={setAccordionValue} className="w-full bg-card rounded-lg border shadow-sm overflow-hidden" defaultValue={!sortedTrips.length ? 'search-filter' : undefined}>
          <AccordionItem value="search-filter" className="border-none">
            <AccordionTrigger className="p-4 hover:no-underline font-semibold text-sm bg-blue-600 ">
              <div className="flex items-center gap-2"><Filter className="w-4 h-4 text-white" /><span>{t('searchFilter')}</span></div>
            </AccordionTrigger>
            <AccordionContent className="p-4 pt-0 border-t bg-[#020617]">
              <div className="grid grid-cols-1 gap-4 pt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  {/*من دوله */}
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
                  {/*من مدينه */}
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  {/*الي دوله */}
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
                  {/*الي مدينه */}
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  {/* فلتر باسم الناقل */}
                  <div className="space-y-2">
                    <Label className="text-muted-foreground flex items-center gap-2">
                      <User className="h-4 w-4 text-primary" /> اسم الناقل
                    </Label>
                    <Input
                      placeholder="ابحث باسم الناقل..."
                      value={searchCarrierName}
                      onChange={(e) => setSearchCarrierName(e.target.value)}
                      className="h-12 bg-card/50 border-muted"
                    />
                  </div>
                  {/* نوع المركبة */}
                  <div className="space-y-2">
                    <Label className="text-muted-foreground flex items-center gap-2">
                      <Car className="h-4 w-4 text-primary" /> نوع المركبة
                    </Label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { value: 'any', label: 'أي نوع' },
                        { value: 'small', label: 'سيارة' },
                        { value: 'bus', label: 'حافلة' },
                      ].map((option) => (
                        <label
                          key={option.value}
                          className={cn(
                            "border rounded-md p-3 text-center cursor-pointer text-sm font-medium transition-colors",
                            searchVehicleType === option.value
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-card/50 border-muted hover:bg-muted/50"
                          )}
                        >
                          <input
                            type="radio"
                            value={option.value}
                            checked={searchVehicleType === option.value}
                            onChange={() => setSearchVehicleType(option.value as any)}
                            className="sr-only"
                          />
                          {option.label}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 ">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn("w-full justify-start text-left h-12 bg-card/50 ", !searchDate && "text-muted-foreground")}>
                        <CalendarIcon className="ml-2 h-4 w-4" />
                        {searchDate ? format(searchDate, "PPP", { locale: locale === 'ar' ? arSA : enUS }) : t('travelDate')}

                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start"><CalendarPicker mode="single" selected={searchDate} onSelect={setSearchDate} locale={locale === 'ar' ? arSA : enUS} disabled={{ before: new Date() }} /></PopoverContent>
                  </Popover>
                  <Select onValueChange={(v) => setSearchSeats(parseInt(v))} value={String(searchSeats)}>
                    <SelectTrigger className="h-12 bg-card/50"><SelectValue placeholder={t('seatCount')} /></SelectTrigger>
                    <SelectContent>{[1, 2, 3, 4, 5, 6, 7, 8].map(n => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                {sortedTrips.length === 0 ?
                  <div className="flex items-center justify-between">
                    <div className="w-2/3">
                      <h3 className="text-lg font-bold mb-2">{t('noScheduledTrips')}</h3>
                    </div>
                    <div className="W-1/3 rounded-md">
                      <Button onClick={() => {
                        setShowToastOnRequest(true);
                        user ? setIsRequestOpen(true) : setIsAuthRedirectOpen(true)
                      }} className="gap-2"><Send className="h-4 w-4" /> {t('createSpecialRequest')}</Button>

                    </div>
                  </div> :

                  <div className="W-1/3 rounded-md ms-auto">
                    <Button onClick={() => {
                      setShowToastOnRequest(true);
                      user ? setIsRequestOpen(true) : setIsAuthRedirectOpen(true)
                    }} className="gap-2"><Send className="h-4 w-4" /> {t('createSpecialRequest')}</Button>
                  </div>
                }

              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
        <div className="space-y-6">
          <LocalErrorBoundary fallbackTitle="تعثر عرض الرحلات المتاحة">
            {isLoadingTrips ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{[1, 2, 3].map(i => <Skeleton key={i} className="h-48 w-full rounded-lg" />)}</div>
            ) : sortedTrips.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-10 px-4 border-2 border-dashed rounded-lg bg-secondary/5">
                <ShipWheel className="h-10 w-10 text-primary/40 mb-4" />
                <h3 className="text-lg font-bold mb-2">{t('backToDashboard')}</h3>
                <Button
                  onClick={() => {
                    setShowToastOnRequest(false);

                    // ✅ إغلاق الفلتر
                    setAccordionValue(undefined);
                    // ✅ كلير الفلتر
                    setSearchOriginCountry('');
                    setSearchOriginCity('');
                    setSearchDestinationCountry('');
                    setSearchDestinationCity('');
                    setSearchDate(undefined);
                    setSearchSeats(1);
                    setSearchVehicleType('any');
                    setSearchCarrierName('');
                    // ✅ فتح الطلب
                    user ? setIsRequestOpen(true) : setIsAuthRedirectOpen(true);
                  }}
                  className="gap-2"
                >
                  {t('title')}
                </Button>
                {/* <Button onClick={() => user ? setIsRequestOpen(true) : setIsAuthRedirectOpen(true)} className="gap-2"> {t('title')}</Button> */}
              </div>

            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-2">
                {/* {sortedTrips.map(trip => <ScheduledTripCard key={trip.id} trip={trip} />)} */}
                {sortedTrips.slice(0, visibleCount).map(trip => <ScheduledTripCard key={trip.id} trip={trip} />)}
              </div>
            )}
          </LocalErrorBoundary>
        </div>
        {sortedTrips.length > 0 && sortedTrips.length > 10 && (visibleCount < sortedTrips.length ? (
          <div className="flex justify-center pt-2">
            <Button
              variant="outline"
              size="lg"
              onClick={() => setVisibleCount(prev => prev + 10)}
              className="w-full max-w-sm border-primary/40 hover:border-primary hover:bg-primary/5 font-semibold gap-2"
            >
              <ChevronDown className="h-4 w-4" />
              عرض الرحلات التالية ⬇️
            </Button>
          </div>
        ) : (<div className="flex justify-center pt-2">
          <Button
            variant="outline"
            size="lg"
            onClick={() => setVisibleCount(prev => prev - 10)}
            className="w-full max-w-sm border-primary/40 hover:border-primary hover:bg-primary/5 font-semibold gap-2"
          >
            <ChevronUp className="h-4 w-4" />
            عرض الرحلات السابقة ⬆️
          </Button>
        </div>))}
      </div >


      <AuthRedirectDialog isOpen={isAuthRedirectOpen} onOpenChange={setIsAuthRedirectOpen} />
      <RequestDialog
        showValidationToast={showToastOnRequest}
        isOpen={isRequestOpen}
        onOpenChange={setIsRequestOpen}
        searchParams={{
          origin: searchOriginCity,
          destination: searchDestinationCity,
          departureDate: searchDate,
          passengers: searchSeats,
          carrierName: searchCarrierName || undefined,
          vehicleType: searchVehicleType !== 'any' ? searchVehicleType : undefined,
          // ✅ لو في اسم ناقل → Direct، لو لا → General
          requestType: searchCarrierName.trim() ? 'Direct' : 'General',
          // ✅ جيب carrierId من الرحلة المطابقة
          targetCarrierId: searchCarrierName.trim()
            ? sortedTrips.find(t =>
              t.carrierName?.toLowerCase().includes(searchCarrierName.toLowerCase())
            )?.carrierId
            : undefined,
        }}
        onSuccess={() => router.push('/history')}
      />
    </AppLayout >
  );
}
