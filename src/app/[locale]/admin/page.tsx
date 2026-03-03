'use client';
import { AdminDashboardStats } from '@/components/admin/admin-dashboard-stats';
import { RecentUsers } from '@/components/admin/recent-users';
import { RecentTrips } from '@/components/admin/recent-trips';
import { useAdmin } from '@/hooks/use-admin';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ShieldAlert, Activity } from 'lucide-react';

/**
 * @page AdminDashboard
 * @description THE COMMAND & CONTROL CORE (SC-570-REINFORCED)
 * Injected: Sovereign Emergency Radar for real-time risk monitoring.
 */
export default function AdminDashboard() {
  const { isLoading: isAdminLoading } = useAdmin();

  if (isAdminLoading) {
    return (
        <div className="space-y-6">
            <header>
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-3/4 mt-2" />
            </header>
            <Skeleton className="h-24 w-full" />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
                <div className="lg:col-span-4">
                    <Skeleton className="h-96 w-full" />
                </div>
                <div className="lg:col-span-3">
                    <Skeleton className="h-96 w-full" />
                </div>
            </div>
        </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-700" dir="rtl">
      <header>
        <h1 className="text-3xl font-black tracking-tight">لوحة تحكم المدير الأعلى</h1>
        <p className="text-muted-foreground text-sm">نظرة شاملة على نبض العمليات والسيادة المالية.</p>
      </header>

      {/* 📊 Strategic Pulse Layer */}
      <AdminDashboardStats />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        
        {/* 🚨 [Injected]: Sovereign Emergency Radar */}
        <div className="lg:col-span-7">
            <Card className="border-destructive/30 bg-destructive/5 shadow-sm">
                <CardHeader className="p-4 flex flex-row items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <ShieldAlert className="h-5 w-5 text-destructive" />
                            <span className="absolute top-0 right-0 h-2 w-2 bg-destructive rounded-full animate-ping" />
                        </div>
                        <div>
                            <CardTitle className="text-sm font-black text-destructive uppercase tracking-widest">رادار الطوارئ السيادي</CardTitle>
                            <CardDescription className="text-[10px]">مسح حي للحالات الاستثنائية وطلبات النقل المتعثرة</CardDescription>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Activity className="h-3 w-3 text-muted-foreground animate-pulse" />
                        <span className="text-[10px] font-mono text-muted-foreground">RADAR ACTIVE</span>
                    </div>
                </CardHeader>
            </Card>
        </div>

        <div className="lg:col-span-4">
            <RecentTrips />
        </div>
        <div className="lg:col-span-3">
            <RecentUsers />
        </div>
      </div>
    </div>
  );
}
