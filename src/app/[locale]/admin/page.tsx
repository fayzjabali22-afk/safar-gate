
'use client';

import { useEffect, useState, useTransition } from 'react';
import { AdminDashboardStats } from '@/components/admin/admin-dashboard-stats';
import { AdminStrategicVisualizer } from '@/components/admin/admin-strategic-visualizer'; 
import { useAdmin } from '@/hooks/use-admin';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from '@/components/ui/badge';
import { Globe, LayoutGrid, AlertCircle, Zap, Info } from 'lucide-react';
import { CITIES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useStrategicIntelligence } from '@/hooks/use-strategic-intelligence';
import { LocalErrorBoundary } from '@/components/ui/local-error-boundary';

/**
 * @page AdminDashboard
 * @description THE ARTERIAL CONTROL CENTER (REINFORCED ARTERY - SC-670)
 * [SC-670]: Enforced strict URL persistence for Geo-Memory to prevent Context Rupture.
 */
export default function AdminDashboard() {
  const { isLoading: isAdminLoading } = useAdmin();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [mounted, setMounted] = useState(false);
  
  // [SC-670] Artery Persistence: URL is the Source of Truth
  const selectedCountry = searchParams.get('country') || 'all';

  useEffect(() => {
    setMounted(true);
    // [PROTOCOL 55] Restore Memory Artery
    const memory = localStorage.getItem('safar_admin_geo_memory');
    if (!searchParams.get('country') && memory && memory !== 'all') {
      const params = new URLSearchParams(searchParams.toString());
      params.set('country', memory);
      router.replace(`${pathname}?${params.toString()}`);
    }
  }, [searchParams, router, pathname]);

  const { growth, routes, dailyVolume, metrics, isLoading: isIntelLoading } = useStrategicIntelligence(selectedCountry);

  const handleCountryChange = (val: string) => {
    // 1. Sync Physical Memory (LocalStorage)
    localStorage.setItem('safar_admin_geo_memory', val);
    
    // 2. Sync Arterial Memory (URL)
    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (val === 'all') params.delete('country');
      else params.set('country', val);
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const isLoading = isAdminLoading || !mounted;

  if (isLoading) {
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
          <p className="text-muted-foreground text-sm mt-1">نظام الاستخبارات الموحد: وضعية الرؤية الشاملة [Arterial Synced].</p>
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

      <LocalErrorBoundary fallbackTitle="تعثرت عدادات القيادة">
        <AdminDashboardStats 
            countryFilter={selectedCountry} 
            data={metrics} 
            isLoading={isIntelLoading} 
        />
      </LocalErrorBoundary>

      <Card className="border-primary/20 bg-primary/5 shadow-none overflow-hidden relative border-dashed">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary animate-pulse" />
          <CardHeader className="p-4 flex flex-row items-center justify-between">
              <div className="flex items-center gap-3">
                  <Zap className="h-5 w-5 text-primary animate-pulse" />
                  <div>
                      <CardTitle className="text-xs font-black text-primary uppercase tracking-widest">وضع الاستعداد الأقصى</CardTitle>
                      <CardDescription className="text-[10px]">تحليل النبض والنمو من خلال الشريان الموحد.</CardDescription>
                  </div>
              </div>
              <div className="bg-background/50 px-2 py-1 rounded border text-[9px] font-bold text-muted-foreground flex items-center gap-1">
                  <Info className="h-3 w-3" /> تمَّ تحديث النبض الآن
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
              Sovereign Artery v5.5 [SC-670]
          </div>
      </div>

    </div>
  );
}
