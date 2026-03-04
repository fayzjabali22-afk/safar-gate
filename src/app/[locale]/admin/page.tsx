'use client';

import { useEffect, useState, useTransition } from 'react';
import { AdminDashboardStats } from '@/components/admin/admin-dashboard-stats';
import { useAdmin } from '@/hooks/use-admin';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from '@/components/ui/badge';
import { Globe, TrendingUp, Zap, Loader2, LayoutGrid, Info } from 'lucide-react';
import { CITIES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { useSearchParams, useRouter } from 'next/navigation';
import { RecentTrips } from '@/components/admin/recent-trips';
import { RecentUsers } from '@/components/admin/recent-users';

/**
 * @page AdminDashboard
 * @description THE STRATEGIC OPERATIONS HUB (SC-612-DEEP-DIVE)
 * [SC-612]: Simplified main page to be a "Portal Hub".
 * Protocol 13: Transition-aware visuals.
 * CSS Freeze: 100% compliant.
 */
export default function AdminDashboard() {
  const { isLoading: isAdminLoading } = useAdmin();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [mounted, setMounted] = useState(false);
  
  const selectedCountry = searchParams.get('country') || 'all';

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleCountryChange = (val: string) => {
    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (val === 'all') params.delete('country');
      else params.set('country', val);
      router.push(`?${params.toString()}`);
    });
  };

  if (isAdminLoading || !mounted) {
    return (
        <div className="space-y-6">
            <header className="flex justify-between items-end">
                <div className="space-y-2 w-1/2"><Skeleton className="h-8 w-full" /><Skeleton className="h-4 w-3/4" /></div>
                <Skeleton className="h-10 w-40" />
            </header>
            <div className="grid gap-4 md:grid-cols-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
            <Skeleton className="h-[400px] w-full" />
        </div>
    );
  }

  return (
    <div className={cn(
        "space-y-6 animate-in fade-in duration-700 pb-10 transition-opacity",
        isPending && "opacity-50 pointer-events-none"
    )} dir="rtl">
      
      {/* 🏛️ Sovereign Header */}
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
          <p className="text-muted-foreground text-sm mt-1">نظام الاستخبارات الموحد: اضغط على أي مؤشر للغوص في التفاصيل العميقة.</p>
        </div>

        <div className="flex items-center gap-3 bg-card p-2 rounded-xl border shadow-sm ring-primary/10 focus-within:ring-2 transition-all">
            <Globe className={cn("h-5 w-5 text-primary", isPending && "animate-spin")} />
            <Select value={selectedCountry} onValueChange={handleCountryChange}>
                <SelectTrigger className="w-[200px] border-0 bg-transparent focus:ring-0 font-bold">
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

      {/* 📊 Portal Stats (The Gateway to Deep Dives) */}
      <AdminDashboardStats countryFilter={selectedCountry} />

      {/* ⚡ Strategic Guidance Banner */}
      <Card className="border-primary/20 bg-primary/5 shadow-none overflow-hidden relative">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary animate-pulse" />
          <CardHeader className="p-4 flex flex-row items-center justify-between">
              <div className="flex items-center gap-3">
                  <div className="relative">
                    <Zap className="h-5 w-5 text-primary" />
                    <span className="absolute -top-1 -right-1 h-2 w-2 bg-primary rounded-full animate-ping" />
                  </div>
                  <div>
                      <CardTitle className="text-sm font-black text-primary uppercase tracking-widest">
                        {isPending ? 'جاري معايرة الحقيقة...' : 'المركز الاستخباراتي جاهز'}
                      </CardTitle>
                      <CardDescription className="text-[10px]">اضغط على البطاقات أعلاه لاستعراض المخططات البيانية والنمو التاريخي.</CardDescription>
                  </div>
              </div>
              <div className="bg-background/50 px-2 py-1 rounded border text-[9px] font-bold text-muted-foreground flex items-center gap-1">
                  <Info className="h-3 w-3" /> تمَّ تحديث النبض الآن
              </div>
          </CardHeader>
      </Card>

      {/* 📈 Operational Snapshots (Recent Activity) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <RecentTrips />
          <RecentUsers />
      </div>

    </div>
  );
}
