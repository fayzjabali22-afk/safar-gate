'use client';

import { useUserProfile } from '@/hooks/use-user-profile';
import { ProxyBookingForm } from '@/components/agent/proxy-booking-form';
import { 
  Activity, Cloud, Loader2, Clock, 
  Bus, Car, Calendar as CalendarIcon, Filter, 
  UserCheck, PlaneTakeoff, PlaneLanding, ChevronsUpDown, Check, Target, 
  TrendingUp, Smartphone, Terminal, Zap, Search
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useState, useMemo, useCallback } from 'react';
import { useDoc, useFirestore, useMemoFirebase, useCollection } from '@/firebase';
import { doc, collection, query, where, orderBy, limit } from 'firebase/firestore';
import type { Staff } from '@/types/staff';
import type { Trip } from '@/lib/data';
import { formatDate } from '@/lib/formatters';
import { useLocale } from 'next-intl';
import { getCityName } from '@/lib/constants';
import { useActiveMarkets } from '@/hooks/use-active-markets';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSovereignSearch } from '@/hooks/use-sovereign-search';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';
import { format } from 'date-fns';
import { triggerHaptic } from '@/lib/utils';

/**
 * @page AgentDashboard
 * @description THE REINFORCED SOVEREIGN CLOUD (STERILIZED - V10.0 - DIAMOND SEAL)
 * [PROTOCOL 43]: Loose Coupling. UI is a pure consumer of the Sovereign Search Artery.
 * [PROTOCOL 13]: PWA Optimized layout with vertical scroll lockdown.
 * [V10.0]: Integrated full Discovery Radar with Fleet and Scheduled Trip synchronization.
 */
export default function AgentDashboard() {
  const { profile, isLoading, user, securityLevel } = useUserProfile();
  const firestore = useFirestore();
  const locale = useLocale();
  const { activeMarkets, isLoading: isLoadingMarkets } = useActiveMarkets();
  
  // --- 🛰️ SMART FILTER UI STATE ---
  const [originCountry, setOriginCountry] = useState('');
  const [originCity, setOriginCity] = useState('');
  const [destCountry, setDestCountry] = useState('');
  const [destCity, setDestCity] = useState('');
  const [travelDate, setTravelDate] = useState<Date | undefined>(undefined);
  const [seats, setSeats] = useState(1);
  const [vehicleCategory, setVehicleCategory] = useState<'any' | 'small' | 'bus'>('any');

  const [openOrigin, setOpenOrigin] = useState(false);
  const [openDest, setOpenDest] = useState(false);

  // 1. [PROTOCOL 88]: Metrics Pulse (Shielded for Master Role)
  const isMaster = securityLevel === 'MASTER';
  
  const staffRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid || isMaster) return null;
    return doc(firestore, 'staff_registry', user.uid);
  }, [firestore, user?.uid, isMaster]);

  const { data: staffData, isLoading: isStaffLoading } = useDoc<Staff>(staffRef);

  // 2. [CORE ENGINE]: Sovereign Discovery Radar (Loose Coupling - SCR-827)
  const { matchedTrips, matchedCarriers, isLoading: isRadarLoading, isActive: isRadarActive } = useSovereignSearch({
    originCity,
    destCity,
    travelDate,
    seats,
    vehicleCategory
  });

  // 3. [LIVE FEED]: Recent Operations (Shielded for Master)
  const recentProxiesQuery = useMemoFirebase(() => {
    if (!firestore || !user?.uid || isMaster) return null;
    return query(
      collection(firestore, 'trips'),
      where('agentId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );
  }, [firestore, user?.uid, isMaster]);

  const { data: recentProxies } = useCollection<Trip>(recentProxiesQuery);

  // --- 🧪 MEMOIZED HANDLERS (PROTOCOL 16) ---
  
  const metrics = useMemo(() => {
    if (isMaster) {
        return { target: 50, current: 35, progress: 70, bonus: 250, currency: 'USD' };
    }
    const data = staffData || (profile as any);
    const target = data?.agentTarget || 50;
    const current = data?.currentBalance || 0;
    const bonus = data?.agentBonus || 0;
    
    return {
      target,
      current,
      progress: Math.min((current / target) * 100, 100),
      bonus,
      currency: data?.currency || profile?.currency || 'JOD'
    };
  }, [staffData, profile, isMaster]);

  const handleOriginSelect = useCallback((id: string) => {
    triggerHaptic('light');
    setOriginCountry(id);
    setOriginCity('');
    setOpenOrigin(false);
  }, []);

  const handleDestSelect = useCallback((id: string) => {
    triggerHaptic('light');
    setDestCountry(id);
    setDestCity('');
    setOpenDest(false);
  }, []);

  if (isLoading || (isStaffLoading && !isMaster) || isLoadingMarkets) {
     return (
        <div className="flex justify-center items-center h-screen bg-slate-950">
            <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <p className="text-primary font-mono text-[10px] uppercase tracking-widest animate-pulse">Syncing Sovereign Data...</p>
            </div>
        </div>
     );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in duration-700 p-4 pb-32" dir="rtl">
      
      <header className="flex justify-between items-center px-2">
          <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-xl border border-primary/20">
                <Cloud className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="font-black text-xl tracking-tighter text-foreground">سحاب الوكيل</h1>
                <p className="text-[10px] font-mono text-primary/60 uppercase tracking-widest">Sovereign Radar v4.5 [Discovery Active]</p>
              </div>
          </div>
          <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-black text-[9px] gap-1 px-3 py-1 shadow-sm rounded-full">
              <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              نبض متصل
          </Badge>
      </header>

      {/* --- 📊 METRICS PULSE --- */}
      <Card className="border-primary/10 shadow-2xl overflow-hidden rounded-[2.5rem] bg-card relative">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
        <CardContent className="space-y-6 pt-6">
            <div className="flex justify-between items-center">
                <div className="text-right">
                    <h2 className="text-2xl font-black tracking-tight text-foreground">
                        {isMaster ? 'القائد فايز' : `كابتن ${profile?.firstName}`}
                    </h2>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">إنجازات الوكيل السيادي</p>
                </div>
                <div className="p-3 bg-primary/10 rounded-2xl text-primary shadow-inner">
                    {isMaster ? <Terminal className="h-6 w-6" /> : <TrendingUp className="h-6 w-6" />}
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-muted/30 rounded-3xl border border-dashed text-right shadow-inner">
                    <span className="text-[9px] text-muted-foreground font-black uppercase">المكافأة المستهدفة</span>
                    <p className="text-xl font-black text-primary font-mono">{metrics.bonus} <span className="text-xs">{metrics.currency}</span></p>
                </div>
                <div className="p-4 bg-muted/30 rounded-3xl border border-dashed text-right shadow-inner">
                    <span className="text-[9px] text-muted-foreground font-black uppercase">التقدم الميداني</span>
                    <p className="text-xl font-black text-foreground font-mono">{metrics.current} / {metrics.target}</p>
                </div>
            </div>
            <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-black uppercase text-muted-foreground">
                    <span>مؤشر الإنجاز</span>
                    <span className="text-primary">{metrics.progress.toFixed(0)}%</span>
                </div>
                <Progress value={metrics.progress} className="h-2 bg-muted rounded-full" />
            </div>
        </CardContent>
      </Card>

      {/* --- 📡 SMART SEARCH CAPSULE [SCR-827] --- */}
      <div className="space-y-4">
        <h3 className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em] px-2 flex items-center justify-start gap-2">
            <Filter className="h-3 w-3 text-primary" />
            رادار الاستكشاف الاستراتيجي
        </h3>
        
        <Card className="border-primary/10 bg-card/50 backdrop-blur-md rounded-[2.5rem] overflow-hidden shadow-2xl border-2">
            <CardContent className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Origin Artery */}
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black text-primary uppercase flex items-center gap-1">
                            <PlaneTakeoff className="h-3 w-3" /> نقطة الانطلاق
                        </Label>
                        <div className="flex flex-col gap-2">
                            <Popover open={openOrigin} onOpenChange={setOpenOrigin}>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className="w-full justify-between h-11 bg-background text-xs font-bold border-primary/10 rounded-xl">
                                        {originCountry ? activeMarkets.find(m => m.id === originCountry)?.name : "اختر دولة"}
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
                                                        <Check className={cn("mr-2 h-3 w-3", originCountry === m.id ? "opacity-100" : "opacity-0")} />
                                                        {m.name}
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </PopoverContent>
                            </Popover>
                            <Select value={originCity} onValueChange={setOriginCity} disabled={!originCountry}>
                                <SelectTrigger className="h-11 text-xs font-bold rounded-xl"><SelectValue placeholder="اختر مدينة" /></SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    {originCountry && activeMarkets.find(m => m.id === originCountry)?.cities.map(c => (
                                        <SelectItem key={c} value={c} className="text-xs font-bold">{getCityName(c, locale)}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Destination Artery */}
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black text-primary uppercase flex items-center gap-1">
                            <PlaneLanding className="h-3 w-3" /> وجهة الوصول
                        </Label>
                        <div className="flex flex-col gap-2">
                            <Popover open={openDest} onOpenChange={setOpenDest}>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className="w-full justify-between h-11 bg-background text-xs font-bold border-primary/10 rounded-xl">
                                        {destCountry ? activeMarkets.find(m => m.id === destCountry)?.name : "اختر دولة"}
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
                                                        <Check className={cn("mr-2 h-3 w-3", destCountry === m.id ? "opacity-100" : "opacity-0")} />
                                                        {m.name}
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </PopoverContent>
                            </Popover>
                            <Select value={destCity} onValueChange={setDestCity} disabled={!destCountry}>
                                <SelectTrigger className="h-11 text-xs font-bold rounded-xl"><SelectValue placeholder="اختر مدينة" /></SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    {destCountry && activeMarkets.find(m => m.id === destCountry)?.cities.map(c => (
                                        <SelectItem key={c} value={c} className="text-xs font-bold">{getCityName(c, locale)}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                {/* Refinement Artery */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 border-t border-dashed pt-4">
                    <div className="space-y-1">
                        <Label className="text-[9px] font-black text-muted-foreground uppercase">التاريخ</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className={cn("w-full h-10 text-[10px] font-bold bg-muted/20 rounded-xl", !travelDate && "text-muted-foreground")}>
                                    <CalendarIcon className="ml-2 h-3 w-3" />
                                    {travelDate ? format(travelDate, "dd/MM/yyyy") : "اختياري"}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 rounded-2xl"><CalendarPicker mode="single" selected={travelDate} onSelect={setTravelDate} /></PopoverContent>
                        </Popover>
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[9px] font-black text-muted-foreground uppercase">الركاب</Label>
                        <Input type="number" value={seats} onChange={e => setSeats(Number(e.target.value))} className="h-10 text-xs font-black text-center rounded-xl" min={1} />
                    </div>
                    <div className="space-y-1 col-span-2 md:col-span-1">
                        <Label className="text-[9px] font-black text-muted-foreground uppercase">صنف المركبة</Label>
                        <div className="flex gap-1">
                            <Button variant={vehicleCategory === 'any' ? 'default' : 'outline'} size="sm" className="h-10 flex-1 text-[10px] font-black rounded-xl" onClick={() => setVehicleCategory('any')}>الكل</Button>
                            <Button variant={vehicleCategory === 'small' ? 'default' : 'outline'} size="sm" className="h-10 flex-1 text-[10px] font-black rounded-xl" onClick={() => setVehicleCategory('small')}><Car className="h-3 w-3" /></Button>
                            <Button variant={vehicleCategory === 'bus' ? 'default' : 'outline'} size="sm" className="h-10 flex-1 text-[10px] font-black rounded-xl" onClick={() => setVehicleCategory('bus')}><Bus className="h-3 w-3" /></Button>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>

        {/* --- 🌐 DISCOVERY RADAR RESULTS (The Independent Island) --- */}
        <LocalErrorBoundary fallbackTitle="تعثر محرك الاستكشاف الميداني">
            <Tabs defaultValue="trips" className="w-full">
                <TabsList className="grid w-full grid-cols-2 h-14 bg-card/50 border rounded-[1.5rem] p-1 mb-4 shadow-sm">
                    <TabsTrigger value="trips" className="font-black text-xs gap-2 data-[state=active]:bg-primary data-[state=active]:text-black rounded-2xl transition-all">
                        <Clock className="h-4 w-4" /> رحلات مجدولة
                    </TabsTrigger>
                    <TabsTrigger value="carriers" className="font-black text-xs gap-2 data-[state=active]:bg-primary data-[state=active]:text-black rounded-2xl transition-all">
                        <UserCheck className="h-4 w-4" /> أسطول الناقلين
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="trips" className="animate-in slide-in-from-bottom-2 duration-500">
                    {isRadarLoading ? (
                        <div className="p-10 text-center"><Loader2 className="h-8 w-8 animate-spin text-primary/30 mx-auto" /></div>
                    ) : !isRadarActive ? (
                        <div className="p-12 text-center text-xs text-muted-foreground bg-muted/10 rounded-[2.5rem] border-2 border-dashed border-primary/10">
                            <Search className="h-8 w-8 mx-auto mb-2 opacity-20" />
                            حدد مسار الرحلة لتفعيل الرادار الاستكشافي.
                        </div>
                    ) : matchedTrips.length === 0 ? (
                        <div className="p-12 text-center text-xs text-muted-foreground bg-muted/10 rounded-[2.5rem] border-2 border-dashed border-primary/10">
                            لا توجد رحلات مجدولة حالياً لهذا المسار.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {matchedTrips.map(trip => (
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

                <TabsContent value="carriers" className="animate-in slide-in-from-bottom-2 duration-500">
                    {isRadarLoading ? (
                        <div className="p-10 text-center"><Loader2 className="h-8 w-8 animate-spin text-primary/30 mx-auto" /></div>
                    ) : !isRadarActive ? (
                        <div className="p-12 text-center text-xs text-muted-foreground bg-muted/10 rounded-[2.5rem] border-2 border-dashed border-primary/10">
                            حدد مسار الرحلة لرؤية الكباتن المعتمدين لهذا الخط.
                        </div>
                    ) : matchedCarriers.length === 0 ? (
                        <div className="p-12 text-center text-xs text-muted-foreground bg-muted/10 rounded-[2.5rem] border-2 border-dashed border-primary/10">
                            لم يتم رصد كباتن مسجلين على هذا الخط حالياً.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3">
                            {matchedCarriers.map(carrier => (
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

      {/* --- 🚀 RECENT OPERATIONS RADAR --- */}
      <LocalErrorBoundary fallbackTitle="تعثر رادار العمليات">
        <div className="space-y-3">
            <h3 className="text-[11px] font-black text-muted-foreground uppercase tracking-widest px-2 flex items-center justify-start gap-2">
                <Activity className="h-3.5 w-3.5 text-primary" />
                آخر العمليات الميدانية
            </h3>
            
            <div className="space-y-2">
            {isMaster ? (
                // MASTER VIEW: High-level overview
                [
                    { id: 'm1', passengerName: 'أحمد علي', origin: 'amman', destination: 'riyadh', status: 'Confirmed' },
                    { id: 'm2', passengerName: 'سارة محمد', origin: 'zarqa', destination: 'jeddah', status: 'Pending-Carrier-Confirmation' }
                ].map((trip) => (
                    <div key={trip.id} className="bg-card border border-border/50 p-4 rounded-[1.5rem] flex justify-between items-center opacity-80 border-dashed">
                        <div className="flex items-center gap-3">
                            <div className={cn("h-2 w-2 rounded-full", trip.status === 'Confirmed' ? "bg-emerald-500" : "bg-amber-500")} />
                            <div>
                                <p className="text-xs font-black">{trip.passengerName} (Mock)</p>
                                <p className="text-[10px] text-muted-foreground font-mono">{getCityName(trip.origin, locale)} ← {getCityName(trip.destination, locale)}</p>
                            </div>
                        </div>
                        <Badge variant="outline" className="text-[8px] font-black uppercase rounded-full">Preview Mode</Badge>
                    </div>
                ))
            ) : (
                recentProxies?.map((trip: Trip) => (
                    <div key={trip.id} className="bg-card border border-border/50 p-4 rounded-[1.5rem] flex justify-between items-center animate-in slide-in-from-right-2 shadow-sm transition-all hover:border-primary/20">
                    <div className="flex items-center gap-3">
                        <div className={cn(
                            "h-2 w-2 rounded-full",
                            trip.status === 'Pending-Carrier-Confirmation' ? "bg-amber-500 animate-pulse" : "bg-emerald-500"
                        )} />
                        <div>
                        <p className="text-xs font-black">{trip.passengerName || 'عميل سيادي'}</p>
                        <p className="text-[10px] text-muted-foreground font-mono">{getCityName(trip.origin, locale)} ← {getCityName(trip.destination, locale)}</p>
                        </div>
                    </div>
                    <Badge variant="secondary" className="text-[9px] font-black bg-muted/50 rounded-full px-3">
                        {trip.status === 'Pending-Carrier-Confirmation' ? 'بانتظار الناقل ⏳' : 'منشور للسوق 🌍'}
                    </Badge>
                    </div>
                ))
            )}
            {(!isMaster && (!recentProxies || recentProxies.length === 0)) && (
                <p className="text-center text-[10px] text-muted-foreground py-4 italic">لا يوجد عمليات رصد نشطة حالياً</p>
            )}
            </div>
        </div>
      </LocalErrorBoundary>

      {/* --- ⚡ PROXY BOOKING REACTOR --- */}
      <div className="space-y-4">
        <h3 className="text-xs font-black text-muted-foreground uppercase tracking-[0.2em] px-2 flex items-center justify-start gap-2">
            <Zap className="h-3 w-3 text-primary" />
            غرفة الحجز بالإنابة
        </h3>
        <ProxyBookingForm />
      </div>

    </div>
  );
}
