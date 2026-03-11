
'use client';

import { useState, useCallback, useEffect } from 'react';
import { 
  Bus, Car, Calendar as CalendarIcon, Filter, 
  UserCheck, PlaneTakeoff, PlaneLanding, ChevronsUpDown, Check, Smartphone, Search, Zap, History, MapPin
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { format } from 'date-fns';
import { cn, triggerHaptic } from '@/lib/utils';
import { getCityName } from '@/lib/constants';
import { useSovereignSearch } from '@/hooks/use-sovereign-search';
import { formatDate } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';

/**
 * @component SmartRadar
 * @description THE REINFORCED DISCOVERY ISLAND (STERILIZED - V11.0 - SCR-849)
 * [V11.0]: Injected onCarriersDiscovered callback to feed the SSOT root state.
 * Protocol 88: Zero-Waste via shared state.
 */

interface SmartRadarProps {
  searchParams: {
    originCountry: string;
    originCity: string;
    destCountry: string;
    destCity: string;
    travelDate: Date | undefined;
    seats: number;
    vehicleCategory: 'any' | 'small' | 'bus';
  };
  setSearchParams: (updates: any) => void;
  activeMarkets: any[];
  locale: string;
  onCarriersDiscovered?: (carriers: any[]) => void; // [SCR-849]
}

export function SmartRadar({ searchParams, setSearchParams, activeMarkets, locale, onCarriersDiscovered }: SmartRadarProps) {
  const [openOrigin, setOpenOrigin] = useState(false);
  const [openDest, setOpenDest] = useState(false);
  const [recentRoutes, setRecentRoutes] = useState<any[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('safar_agent_recent_routes');
    if (saved) setRecentRoutes(JSON.parse(saved));
  }, []);

  const { matchedTrips, matchedCarriers, radarStatus } = useSovereignSearch({
    originCity: searchParams.originCity,
    destCity: searchParams.destCity,
    travelDate: searchParams.travelDate,
    seats: searchParams.seats,
    vehicleCategory: searchParams.vehicleCategory
  });

  // [SCR-849] Export discovered carriers to root dashboard (SSOT Pattern)
  useEffect(() => {
    if (onCarriersDiscovered && matchedCarriers) {
        onCarriersDiscovered(matchedCarriers);
    }
  }, [matchedCarriers, onCarriersDiscovered]);

  useEffect(() => {
    if (radarStatus === 'success' && matchedTrips.length > 0) {
      const newRoute = {
        oc: searchParams.originCountry,
        o: searchParams.originCity,
        dc: searchParams.destCountry,
        d: searchParams.destCity,
        label: `${getCityName(searchParams.originCity, locale)} ➝ ${getCityName(searchParams.destCity, locale)}`
      };
      
      setRecentRoutes(prev => {
        const filtered = prev.filter(r => r.o !== newRoute.o || r.d !== newRoute.d);
        const updated = [newRoute, ...filtered].slice(0, 3);
        localStorage.setItem('safar_agent_recent_routes', JSON.stringify(updated));
        return updated;
      });
    }
  }, [radarStatus, matchedTrips.length, searchParams, locale]);

  const handleOriginSelect = useCallback((id: string) => {
    triggerHaptic('light');
    setSearchParams((prev: any) => ({ ...prev, originCountry: id, originCity: '' }));
    setOpenOrigin(false);
  }, [setSearchParams]);

  const handleDestSelect = useCallback((id: string) => {
    triggerHaptic('light');
    setSearchParams((prev: any) => ({ ...prev, destCountry: id, destCity: '' }));
    setOpenDest(false);
  }, [setSearchParams]);

  const applyRecentSnipe = (route: any) => {
    triggerHaptic('success');
    setSearchParams({
        ...searchParams,
        originCountry: route.oc,
        originCity: route.o,
        destCountry: route.dc,
        destCity: route.d
    });
  };

  const LoadingSkeleton = useCallback(() => (
    <div className="space-y-3 animate-in fade-in duration-500">
        {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 w-full bg-muted/20 border border-primary/5 rounded-3xl p-4 flex justify-between items-center">
                <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-8 w-16 rounded-xl" />
            </div>
        ))}
    </div>
  ), []);

  return (
    <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
            <h3 className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-2">
                <Filter className="h-3 w-3 text-primary" />
                رادار الاستكشاف الاستراتيجي
            </h3>
            {recentRoutes.length > 0 && (
                <Badge variant="outline" className="text-[8px] bg-primary/5 text-primary border-primary/10 gap-1 rounded-full px-2">
                    <History className="h-2 w-2" /> الذاكرة نشطة
                </Badge>
            )}
        </div>

        {recentRoutes.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1 px-2 no-scrollbar animate-in slide-in-from-right-4">
                {recentRoutes.map((route, i) => (
                    <Button 
                        key={i} 
                        variant="secondary" 
                        size="sm" 
                        className="h-8 rounded-full text-[9px] font-black gap-1.5 shrink-0 bg-background border border-primary/10 hover:border-primary/40 transition-all"
                        onClick={() => applyRecentSnipe(route)}
                    >
                        <MapPin className="h-3 w-3 text-primary" />
                        {route.label}
                    </Button>
                ))}
            </div>
        )}
        
        <Card className="border-primary/10 bg-card/50 backdrop-blur-md rounded-[2.5rem] overflow-hidden shadow-2xl border-2">
            <CardContent className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black text-primary uppercase flex items-center gap-1">
                            <PlaneTakeoff className="h-3 w-3" /> نقطة الانطلاق
                        </Label>
                        <div className="flex flex-col gap-2">
                            <Popover open={openOrigin} onOpenChange={setOpenOrigin}>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className="w-full justify-between h-11 bg-background text-xs font-bold border-primary/10 rounded-xl">
                                        {searchParams.originCountry ? activeMarkets.find(m => m.id === searchParams.originCountry)?.name : "اختر دولة"}
                                        <ChevronsUpDown className="h-3 w-3 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[200px] p-0 rounded-2xl" align="start">
                                    <Command>
                                        <CommandInput placeholder="بحث..." className="h-9 text-xs" />
                                        <CommandList>
                                            <CommandEmpty>لا توجد نتائج.</CommandEmpty>
                                            <CommandGroup>
                                                {activeMarkets.map(m => (
                                                    <CommandItem key={m.id} onSelect={() => handleOriginSelect(m.id)} className="text-xs font-bold">
                                                        <Check className={cn("mr-2 h-3 w-3", searchParams.originCountry === m.id ? "opacity-100" : "opacity-0")} />
                                                        {m.name}
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </PopoverContent>
                            </Popover>
                            <Select 
                                value={searchParams.originCity || undefined} 
                                onValueChange={(v) => setSearchParams((prev: any) => ({ ...prev, originCity: v }))} 
                                disabled={!searchParams.originCountry}
                            >
                                <SelectTrigger className="h-11 text-xs font-bold rounded-xl"><SelectValue placeholder="اختر مدينة" /></SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    {searchParams.originCountry && activeMarkets.find(m => m.id === searchParams.originCountry)?.cities.map((c: string) => (
                                        <SelectItem key={c} value={c} className="text-xs font-bold">{getCityName(c, locale)}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-[10px] font-black text-primary uppercase flex items-center gap-1">
                            <PlaneLanding className="h-3 w-3" /> وجهة الوصول
                        </Label>
                        <div className="flex flex-col gap-2">
                            <Popover open={openDest} onOpenChange={setOpenDest}>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className="w-full justify-between h-11 bg-background text-xs font-bold border-primary/10 rounded-xl">
                                        {searchParams.destCountry ? activeMarkets.find(m => m.id === searchParams.destCountry)?.name : "اختر دولة"}
                                        <ChevronsUpDown className="h-3 w-3 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[200px] p-0 rounded-2xl" align="start">
                                    <Command>
                                        <CommandInput placeholder="بحث..." className="h-9 text-xs" />
                                        <CommandList>
                                            <CommandEmpty>لا توجد نتائج.</CommandEmpty>
                                            <CommandGroup>
                                                {activeMarkets.map(m => (
                                                    <CommandItem key={m.id} onSelect={() => handleDestSelect(m.id)} className="text-xs font-bold">
                                                        <Check className={cn("mr-2 h-3 w-3", searchParams.destCountry === m.id ? "opacity-100" : "opacity-0")} />
                                                        {m.name}
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </PopoverContent>
                            </Popover>
                            <Select 
                                value={searchParams.destCity || undefined} 
                                onValueChange={(v) => setSearchParams((prev: any) => ({ ...prev, destCity: v }))} 
                                disabled={!searchParams.destCountry}
                            >
                                <SelectTrigger className="h-11 text-xs font-bold rounded-xl"><SelectValue placeholder="اختر مدينة" /></SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    {searchParams.destCountry && activeMarkets.find(m => m.id === searchParams.destCountry)?.cities.map((c: string) => (
                                        <SelectItem key={c} value={c} className="text-xs font-bold">{getCityName(c, locale)}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 border-t border-dashed pt-4">
                    <div className="space-y-1">
                        <Label className="text-[9px] font-black text-muted-foreground uppercase">التاريخ</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className={cn("w-full h-10 text-[10px] font-bold bg-muted/20 rounded-xl", !searchParams.travelDate && "text-muted-foreground")}>
                                    <CalendarIcon className="ml-2 h-3 w-3" />
                                    {searchParams.travelDate ? format(searchParams.travelDate, "dd/MM/yyyy") : "اختياري"}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 rounded-2xl">
                                <CalendarPicker 
                                    mode="single" 
                                    selected={searchParams.travelDate} 
                                    onSelect={(d) => setSearchParams((prev: any) => ({ ...prev, travelDate: d }))} 
                                />
                            </PopoverContent>
                        </Popover>
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[9px] font-black text-muted-foreground uppercase">الركاب</Label>
                        <Input 
                            type="number" 
                            value={searchParams.seats} 
                            onChange={e => setSearchParams((prev: any) => ({ ...prev, seats: parseInt(e.target.value) || 1 }))} 
                            className="h-10 text-xs font-black text-center rounded-xl" 
                            min={1} 
                        />
                    </div>
                    <div className="space-y-1 col-span-2 md:col-span-1">
                        <Label className="text-[9px] font-black text-muted-foreground uppercase">صنف المركبة</Label>
                        <div className="flex gap-1">
                            <Button variant={searchParams.vehicleCategory === 'any' ? 'default' : 'outline'} size="sm" className="h-10 flex-1 text-[10px] font-black rounded-xl" onClick={() => setSearchParams((prev: any) => ({ ...prev, vehicleCategory: 'any' }))}>الكل</Button>
                            <Button variant={searchParams.vehicleCategory === 'small' ? 'default' : 'outline'} size="sm" className="h-10 flex-1 text-[10px] font-black rounded-xl" onClick={() => setSearchParams((prev: any) => ({ ...prev, vehicleCategory: 'small' }))}><Car className="h-3 w-3" /></Button>
                            <Button variant={searchParams.vehicleCategory === 'bus' ? 'default' : 'outline'} size="sm" className="h-10 flex-1 text-[10px] font-black rounded-xl" onClick={() => setSearchParams((prev: any) => ({ ...prev, vehicleCategory: 'bus' }))}><Bus className="h-3 w-3" /></Button>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>

        <LocalErrorBoundary fallbackTitle="تعثر محرك الاستكشاف الميداني">
            <Tabs defaultValue="trips" className="w-full">
                <TabsList className="grid w-full grid-cols-2 h-14 bg-card/50 border rounded-[1.5rem] p-1 mb-4 shadow-sm">
                    <TabsTrigger value="trips" className="font-black text-xs gap-2 data-[state=active]:bg-primary data-[state=active]:text-black rounded-2xl transition-all">
                        <Zap className="h-4 w-4" /> رحلات مجدولة
                    </TabsTrigger>
                    <TabsTrigger value="carriers" className="font-black text-xs gap-2 data-[state=active]:bg-primary data-[state=active]:text-black rounded-2xl transition-all">
                        <UserCheck className="h-4 w-4" /> أسطول الناقلين
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="trips" className="animate-in slide-in-from-bottom-2 duration-500 min-h-[100px]">
                    {radarStatus === 'idle' && (
                        <div className="p-12 text-center text-xs text-muted-foreground bg-muted/10 rounded-[2.5rem] border-2 border-dashed border-primary/10">
                            <Search className="h-8 w-8 mx-auto mb-2 opacity-20" />
                            حدد مسار الرحلة لتفعيل الرادار الاستكشافي.
                        </div>
                    )}
                    {radarStatus === 'loading' && <LoadingSkeleton />}
                    {radarStatus === 'success' && matchedTrips.length === 0 && (
                        <div className="p-12 text-center text-xs text-muted-foreground bg-muted/10 rounded-[2.5rem] border-2 border-dashed border-primary/10">
                            لا توجد رحلات مجدولة حالياً مطابقة لشروطك.
                        </div>
                    )}
                    {radarStatus === 'success' && matchedTrips.length > 0 && (
                        <div className="space-y-3">
                            {matchedTrips.map((trip: any) => (
                                <Card key={trip.id} className="border-primary/10 bg-card hover:border-primary/30 transition-all cursor-pointer rounded-3xl overflow-hidden group shadow-md">
                                    <div className="p-4 flex justify-between items-center">
                                        <div className="space-y-1 text-right">
                                            <div className="flex items-center gap-2">
                                                <Bus className="h-4 w-4 text-primary" />
                                                <span className="text-sm font-black">{trip.carrierName}</span>
                                            </div>
                                            <p className="text-[10px] text-muted-foreground font-bold">{formatDate(trip.departureDate, 'EEEE, d MMMM - HH:mm', locale)}</p>
                                        </div>
                                        <div className="text-left space-y-1">
                                            <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 font-mono text-xs">{trip.price} {trip.currency}</Badge>
                                            <p className="text-[9px] text-muted-foreground font-black uppercase tracking-widest">{trip.availableSeats} مقعد متاح</p>
                                        </div>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="carriers" className="animate-in slide-in-from-bottom-2 duration-500 min-h-[100px]">
                    {radarStatus === 'idle' && (
                        <div className="p-12 text-center text-xs text-muted-foreground bg-muted/10 rounded-[2.5rem] border-2 border-dashed border-primary/10">
                            حدد مسار الرحلة لرؤية الكباتن المعتمدين لهذا الخط.
                        </div>
                    )}
                    {radarStatus === 'loading' && <LoadingSkeleton />}
                    {radarStatus === 'success' && matchedCarriers.length === 0 && (
                        <div className="p-12 text-center text-xs text-muted-foreground bg-muted/10 rounded-[2.5rem] border-2 border-dashed border-primary/10">
                            لم يتم رصد كباتن مسجلين يطابقون شروط بحثك.
                        </div>
                    )}
                    {radarStatus === 'success' && matchedCarriers.length > 0 && (
                        <div className="grid grid-cols-1 gap-3">
                            {matchedCarriers.map((carrier: any) => (
                                <Card key={carrier.id} className="border-primary/5 bg-card/30 group hover:bg-primary/5 transition-all rounded-3xl overflow-hidden shadow-sm">
                                    <div className="p-4 flex justify-between items-center">
                                        <div className="flex items-center gap-3">
                                            <div className="h-10 w-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary group-hover:scale-110 transition-transform shadow-inner">
                                                {(carrier.vehicleCapacity || 0) > 7 ? <Bus className="h-5 w-5" /> : <Car className="h-5 w-5" />}
                                            </div>
                                            <div>
                                                <p className="text-sm font-black">{carrier.officeName || carrier.firstName}</p>
                                                <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-widest">{carrier.vehicleType} • {carrier.vehicleCapacity} مقعد</p>
                                            </div>
                                        </div>
                                        <Button size="sm" variant="ghost" className="h-9 px-4 text-[10px] font-black gap-2 border-primary/10 border hover:bg-primary hover:text-black rounded-xl transition-all">
                                            <Smartphone className="h-3.5 w-3.5" /> تواصل
                                        </Button>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>
            </Tabs>
        </LocalErrorBoundary>
    </div>
  );
}
