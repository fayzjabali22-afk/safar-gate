
'use client';

import { useState } from 'react';
import { AdminDashboardStats } from '@/components/admin/admin-dashboard-stats';
import { AdminStrategicVisualizer } from '@/components/admin/admin-strategic-visualizer';
import { useAdmin } from '@/hooks/use-admin';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShieldAlert, Activity, Globe, TrendingUp, Wallet, BarChart3, MapPin } from 'lucide-react';
import { CITIES } from '@/lib/constants';
import { cn } from '@/lib/utils';

/**
 * @page AdminDashboard
 * @description THE STRATEGIC COMMAND CORE (SC-571-FINAL)
 * Doctrine: Brokerage over Logistics. Pulse over Lists.
 * Unified Strategic Interface for the Sovereign Master.
 */
export default function AdminDashboard() {
  const { isLoading: isAdminLoading } = useAdmin();
  const [selectedCountry, setSelectedCountry] = useState<string>('all');

  if (isAdminLoading) {
    return (
        <div className="space-y-6">
            <header className="flex justify-between items-end">
                <div className="space-y-2 w-1/2">
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                </div>
                <Skeleton className="h-10 w-40" />
            </header>
            <div className="grid gap-4 md:grid-cols-4">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
            </div>
            <Skeleton className="h-[500px] w-full" />
        </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-700 pb-10" dir="rtl">
      {/* 🏛️ Sovereign Header: Strategic Context */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-foreground flex items-center gap-3">
            <TrendingUp className="h-8 w-8 text-primary" />
            غرفة العمليات الإستراتيجية
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            مركز قرار الوسيط المحايد: مراقبة النبض العالمي، النمو، والتوازنات المالية.
          </p>
        </div>

        {/* 🌍 Global Geo-Artery Selector */}
        <div className="flex items-center gap-3 bg-card p-2 rounded-xl border shadow-sm">
            <Globe className="h-5 w-5 text-primary" />
            <Select value={selectedCountry} onValueChange={setSelectedCountry}>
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

      {/* 📊 Strategic Pulse Layer: The Core Metrics */}
      <AdminDashboardStats countryFilter={selectedCountry} />

      {/* 🚨 Sovereign Risk Radar: Exception Monitor */}
      <Card className="border-destructive/20 bg-destructive/5 shadow-none overflow-hidden relative">
          <div className="absolute top-0 left-0 w-1 h-full bg-destructive animate-pulse" />
          <CardHeader className="p-4 flex flex-row items-center justify-between">
              <div className="flex items-center gap-3">
                  <ShieldAlert className="h-5 w-5 text-destructive animate-bounce" />
                  <div>
                      <CardTitle className="text-sm font-black text-destructive uppercase tracking-widest">رادار الاستثناءات والذكاء التشغيلي</CardTitle>
                      <CardDescription className="text-[10px]">مسح حي للرحلات المتعثرة، النزاعات التوثيقية، وتأخر ذمم الاشتراكات.</CardDescription>
                  </div>
              </div>
              <div className="flex items-center gap-2">
                  <Activity className="h-3 w-3 text-destructive/50" />
                  <span className="text-[10px] font-mono text-muted-foreground">SCANNING GRID...</span>
              </div>
          </CardHeader>
      </Card>

      {/* 📈 The Visual Heart: Trends & Intelligence */}
      <div className="grid gap-6 grid-cols-1">
          <AdminStrategicVisualizer country={selectedCountry} />
      </div>

      {/* 🛠️ Sovereign Command Grid: Quick Deep-Dives */}
      <div className="grid gap-4 md:grid-cols-3">
          <Card className="hover:bg-accent/5 transition-colors cursor-pointer group border-primary/10">
              <CardContent className="p-6 flex items-center gap-4">
                  <div className="bg-primary/10 p-3 rounded-full group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                      <MapPin className="h-6 w-6" />
                  </div>
                  <div>
                      <h3 className="font-black text-sm">حيوية المسارات</h3>
                      <p className="text-[10px] text-muted-foreground">تحليل أكثر الخطوط طلباً ونمواً.</p>
                  </div>
              </CardContent>
          </Card>
          <Card className="hover:bg-accent/5 transition-colors cursor-pointer group border-primary/10">
              <CardContent className="p-6 flex items-center gap-4">
                  <div className="bg-orange-500/10 p-3 rounded-full text-orange-600 group-hover:bg-orange-600 group-hover:text-white transition-all">
                      <Wallet className="h-6 w-6" />
                  </div>
                  <div>
                      <h3 className="font-black text-sm">مؤشر الذمم المالية</h3>
                      <p className="text-[10px] text-muted-foreground">مراقبة ديون الناقلين واستدامة التحصيل.</p>
                  </div>
              </CardContent>
          </Card>
          <Card className="hover:bg-accent/5 transition-colors cursor-pointer group border-primary/10">
              <CardContent className="p-6 flex items-center gap-4">
                  <div className="bg-blue-500/10 p-3 rounded-full text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all">
                      <BarChart3 className="h-6 w-6" />
                  </div>
                  <div>
                      <h3 className="font-black text-sm">معدل التحويل (CR)</h3>
                      <p className="text-[10px] text-muted-foreground">نسبة نجاح الوساطة من الطلب إلى التنفيذ.</p>
                  </div>
              </CardContent>
          </Card>
      </div>
    </div>
  );
}
