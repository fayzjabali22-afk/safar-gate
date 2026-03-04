'use client';

import { useEffect, useState, useTransition } from 'react';
import { AdminDashboardStats } from '@/components/admin/admin-dashboard-stats';
import { AdminStrategicVisualizer } from '@/components/admin/admin-strategic-visualizer';
import { useAdmin } from '@/hooks/use-admin';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Activity, Globe, TrendingUp, Wallet, BarChart3, MapPin, Zap, Loader2 } from 'lucide-react';
import { CITIES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { useStrategicIntelligence } from '@/hooks/use-strategic-intelligence';
import { useSearchParams, useRouter } from 'next/navigation';

/**
 * @page AdminDashboard
 * @description THE STRATEGIC BROKERAGE COMMAND (REINFORCED - SC-610)
 * Protocol 30: Sovereign State Management via URL Params.
 * Protocol 13: Transition-aware visuals to prevent flickering.
 * CSS Freeze: 100% compliant.
 */
export default function AdminDashboard() {
  const { isLoading: isAdminLoading } = useAdmin();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [mounted, setMounted] = useState(false);
  
  // 1. Sovereign State: Reading Truth from URL
  const selectedCountry = searchParams.get('country') || 'all';

  // 2. Pulse Intelligence: Reactive to URL Filter
  const { metrics, isLoading: isIntelLoading } = useStrategicIntelligence(selectedCountry);

  useEffect(() => {
    setMounted(true);
  }, []);

  // 3. Artery Sync: Pushing Choice to URL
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
            <Skeleton className="h-[500px] w-full" />
        </div>
    );
  }

  return (
    <div className={cn(
        "space-y-6 animate-in fade-in duration-700 pb-10 transition-opacity",
        isPending && "opacity-50 pointer-events-none" // War Room Effect: Transition Shade
    )} dir="rtl">
      {/* 🏛️ Sovereign Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-black tracking-tight text-foreground flex items-center gap-3">
                <TrendingUp className="h-8 w-8 text-primary" />
                غرفة العمليات الإستراتيجية
            </h1>
            {selectedCountry !== 'all' && (
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 animate-in zoom-in">
                    قطاع: {CITIES[selectedCountry as keyof typeof CITIES]?.name}
                </Badge>
            )}
          </div>
          <p className="text-muted-foreground text-sm mt-1">مركز قرار الوسيط المحايد: مراقبة حيوية السوق، نمو المسارات، والتدفق اليومي.</p>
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

      {/* 📊 Strategic Metrics (Filtered via URL Artery) */}
      <AdminDashboardStats countryFilter={selectedCountry} />

      {/* ⚡ Market Vitality Pulse (Sovereign Flow) */}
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
                        {isPending ? 'جاري معايرة النطاق الجغرافي...' : 'نبض السوق وحيوية التدفق اليومي'}
                      </CardTitle>
                      <CardDescription className="text-[10px]">تحليل حي لكثافة الرحلات وتفاعل المسارات في نطاق: {selectedCountry === 'all' ? 'العالم' : CITIES[selectedCountry as keyof typeof CITIES]?.name}</CardDescription>
                  </div>
              </div>
              <div className="flex items-center gap-2">
                  {isIntelLoading ? <Loader2 className="h-3 w-3 animate-spin text-primary" /> : <Activity className="h-3 w-3 text-primary/50" />}
                  <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-tighter">
                    {isPending ? 'RE-SYNCING...' : 'SCANNING MARKET FLOW...'}
                  </span>
              </div>
          </CardHeader>
      </Card>

      {/* 📈 Strategic Visualizer (Daily Volume & Route Vitality) */}
      <AdminStrategicVisualizer country={selectedCountry} />

      {/* 🛠️ Strategic Deep-Dives */}
      <div className="grid gap-4 md:grid-cols-3">
          {[
            { 
                label: 'حيوية المسارات', 
                val: `${metrics.routeVitality} رحلة/أعلى مسار`, 
                desc: 'تحليل أكثر الخطوط طلباً ونمواً', 
                icon: MapPin, 
                color: 'bg-primary/10 text-primary' 
            },
            { 
                label: 'مؤشر الذمم المالية', 
                val: `${metrics.financialDebt.toFixed(2)} د.أ`, 
                desc: 'مراقبة ديون الناقلين واستدامة التحصيل', 
                icon: Wallet, 
                color: 'bg-orange-500/10 text-orange-600' 
            },
            { 
                label: 'معدل التحويل (CR)', 
                val: `%${metrics.conversionRate}`, 
                desc: 'نسبة نجاح الوساطة من الطلب للتنفيذ', 
                icon: BarChart3, 
                color: 'bg-blue-500/10 text-blue-600' 
            }
          ].map((item, idx) => (
            <Card key={idx} className="hover:bg-accent/5 transition-colors cursor-pointer group border-primary/10">
                <CardContent className="p-6 flex items-center gap-4">
                    <div className={cn("p-3 rounded-full transition-all", item.color)}>
                        <item.icon className="h-6 w-6" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="font-black text-sm">{item.label}</h3>
                            {(isIntelLoading || isPending) && <Loader2 className="h-3 w-3 animate-spin opacity-30" />}
                        </div>
                        <p className="text-lg font-black text-foreground mt-0.5">{(isIntelLoading || isPending) ? '---' : item.val}</p>
                        <p className="text-[10px] text-muted-foreground">{item.desc}</p>
                    </div>
                </CardContent>
            </Card>
          ))}
      </div>
    </div>
  );
}

function Badge({ children, className, variant }: any) {
    return <div className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2", className)}>{children}</div>
}
