
'use client';

import { useEffect, useState, useTransition, useCallback } from 'react';
import { AdminDashboardStats } from '@/components/admin/admin-dashboard-stats';
import { AdminStrategicVisualizer } from '@/components/admin/admin-strategic-visualizer'; 
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from '@/components/ui/badge';
import { Globe, LayoutGrid, AlertCircle, Zap, Info, Coins, Users, ShieldCheck, ArrowLeft } from 'lucide-react';
import { CITIES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { useStrategicIntelligence } from '@/hooks/use-strategic-intelligence';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';

/**
 * @page AdminDashboard
 * @description THE ARTERIAL CONTROL CENTER (REINFORCED - SC-681)
 * [SC-681]: Fixed State Loss in portals by propagating search parameters.
 */
export default function AdminDashboard() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [mounted, setMounted] = useState(false);
  
  const selectedCountry = searchParams.get('country') || 'all';

  useEffect(() => {
    setMounted(true);
    const memory = localStorage.getItem('safar_admin_geo_memory');
    if (!searchParams.get('country') && memory && memory !== 'all') {
      const params = new URLSearchParams(searchParams.toString());
      params.set('country', memory);
      router.replace(`${pathname}?${params.toString()}`);
    }
  }, [searchParams, router, pathname]);

  const { growth, routes, dailyVolume, metrics, isLoading: isIntelLoading } = useStrategicIntelligence(selectedCountry);

  const handleCountryChange = (val: string) => {
    localStorage.setItem('safar_admin_geo_memory', val);
    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (val === 'all') params.delete('country');
      else params.set('country', val);
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  // [SC-681] Arterial Navigation Helper
  const navigateWithContext = useCallback((targetPath: string) => {
    const params = new URLSearchParams(searchParams.toString());
    const finalUrl = `${targetPath}${params.toString() ? `?${params.toString()}` : ''}`;
    router.push(finalUrl);
  }, [router, searchParams]);

  if (!mounted) {
    return (
        <div className="space-y-6 p-6">
            <header className="flex justify-between items-center">
                <Skeleton className="h-10 w-64" />
                <Skeleton className="h-10 w-48" />
            </header>
            <div className="grid gap-4 md:grid-cols-4">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
            </div>
            <Skeleton className="h-[500px] w-full rounded-2xl" />
        </div>
    );
  }

  return (
    <div className={cn(
        "space-y-8 animate-in fade-in duration-700 pb-20 transition-opacity",
        isPending && "opacity-60 pointer-events-none"
    )} dir="rtl">
      
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-black tracking-tight text-foreground flex items-center gap-3">
                <LayoutGrid className="h-8 w-8 text-primary" />
                غرفة العمليات المركزية
            </h1>
            {selectedCountry !== 'all' && (
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 animate-in zoom-in">
                    قطاع: {CITIES[selectedCountry as keyof typeof CITIES]?.name}
                </Badge>
            )}
          </div>
          <p className="text-muted-foreground text-sm mt-1">نظام الاستخبارات الموحد: وضعية الرؤية الشاملة [State Persistent].</p>
        </div>

        <div className="flex items-center gap-3 bg-card p-2 rounded-xl border shadow-sm ring-primary/10 focus-within:ring-2 transition-all">
            <Globe className={cn("h-5 w-5 text-primary", isPending && "animate-spin")} />
            <Select value={selectedCountry} onValueChange={handleCountryChange}>
                <SelectTrigger className="w-[200px] border-0 bg-transparent focus:ring-0 font-bold text-xs">
                    <SelectValue placeholder="تصفية النطاق الجغرافي" />
                </SelectTrigger>
                <SelectContent align="end">
                    <SelectItem value="all">🌍 الرؤية العالمية الشاملة</SelectItem>
                    <div className="h-px bg-muted my-1" />
                    {Object.entries(CITIES).map(([key, { name }]) => (
                        <SelectItem key={key} value={key}>{name}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
      </header>

      <LocalErrorBoundary fallbackTitle="تعثر عدادات القيادة">
        <AdminDashboardStats 
            countryFilter={selectedCountry} 
            data={metrics} 
            isLoading={isIntelLoading} 
        />
      </LocalErrorBoundary>

      <section className="space-y-4">
          <h2 className="text-sm font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2 px-1">
              <ShieldCheck className="h-4 w-4 text-primary" />
              بوابات الإدارة والسيادة
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* [SC-681] Bypassing State Loss via navigateWithContext */}
              <Card 
                className="group cursor-pointer hover:border-primary/50 transition-all bg-card/50 border-primary/10 shadow-sm relative overflow-hidden"
                onClick={() => navigateWithContext('/admin/settings/pricing')}
              >
                  <div className="absolute top-0 right-0 w-20 h-20 bg-primary/5 rounded-full -mr-10 -mt-10 blur-2xl group-hover:bg-primary/10 transition-all" />
                  <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                          <div className="space-y-1">
                              <h3 className="font-black text-lg flex items-center gap-2">
                                  <Coins className="h-5 w-5 text-primary" />
                                  غرفة التسعير
                              </h3>
                              <p className="text-xs text-muted-foreground">إدارة العمولات والموازين المالية دولياً.</p>
                          </div>
                          <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                              <ArrowLeft className="h-5 w-5 text-primary" />
                          </div>
                      </div>
                  </CardContent>
              </Card>

              <Card 
                className="group cursor-pointer hover:border-blue-500/50 transition-all bg-card/50 border-primary/10 shadow-sm relative overflow-hidden"
                onClick={() => navigateWithContext('/admin/staff')}
              >
                  <div className="absolute top-0 right-0 w-20 h-20 bg-blue-500/5 rounded-full -mr-10 -mt-10 blur-2xl group-hover:bg-blue-500/10 transition-all" />
                  <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                          <div className="space-y-1">
                              <h3 className="font-black text-lg flex items-center gap-2">
                                  <Users className="h-5 w-5 text-blue-600" />
                                  سجل الكوادر
                              </h3>
                              <p className="text-xs text-muted-foreground">تجنيد الموظفين وإدارة الصلاحيات المهنية.</p>
                          </div>
                          <div className="h-10 w-10 bg-blue-500/10 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                              <ArrowLeft className="h-5 w-5 text-blue-600" />
                          </div>
                      </div>
                  </CardContent>
              </Card>

              <Card 
                className="group cursor-pointer hover:border-slate-500/50 transition-all bg-card/50 border-primary/10 shadow-sm relative overflow-hidden"
                onClick={() => navigateWithContext('/admin/users')}
              >
                  <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                          <div className="space-y-1">
                              <h3 className="font-black text-lg flex items-center gap-2">
                                  <LayoutGrid className="h-5 w-5 text-slate-600" />
                                  إدارة الجمهور
                              </h3>
                              <p className="text-xs text-muted-foreground">الرقابة والتحكم في الناقلين والمسافرين.</p>
                          </div>
                          <div className="h-10 w-10 bg-slate-500/10 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                              <ArrowLeft className="h-5 w-5 text-slate-600" />
                          </div>
                      </div>
                  </CardContent>
              </Card>
          </div>
      </section>

      <Card className="border-primary/20 bg-primary/5 shadow-none overflow-hidden relative border-dashed">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-primary animate-pulse" />
          <CardHeader className="p-4 flex flex-row items-center justify-between">
              <div className="flex items-center gap-3">
                  <Zap className="h-5 w-5 text-primary animate-pulse" />
                  <div>
                      <CardTitle className="text-xs font-black text-primary uppercase tracking-widest">تحليلات النبض الحي</CardTitle>
                      <CardDescription className="text-[10px]">عرض البيانات الاستراتيجية المستمدة من الشريان الموحد.</CardDescription>
                  </div>
              </div>
              <div className="bg-background/50 px-2 py-1 rounded border text-[9px] font-bold text-muted-foreground flex items-center gap-1">
                  <Info className="h-3 w-3" /> تمَّ تحديث النبض الماسي
              </div>
          </CardHeader>
      </Card>

      <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-purple-600/20 rounded-3xl blur opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200" />
          <LocalErrorBoundary fallbackTitle="تعثر مركز الاستخبارات البصري">
            <AdminStrategicVisualizer 
                country={selectedCountry} 
                growth={growth}
                dailyVolume={dailyVolume}
                routes={routes}
                isLoading={isIntelLoading}
            />
          </LocalErrorBoundary>
      </div>

      <div className="flex flex-col items-center justify-center gap-2 py-10 opacity-30">
          <div className="h-px w-32 bg-gradient-to-r from-transparent via-primary to-transparent" />
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
              <AlertCircle className="h-3 w-3" />
              Sovereign Artery v6.2 [SC-681]
          </div>
      </div>

    </div>
  );
}
