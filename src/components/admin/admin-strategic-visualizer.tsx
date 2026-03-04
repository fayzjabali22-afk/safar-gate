'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend } from 'recharts';
import { TrendingUp, MapPin, Zap, Info, Loader2, Activity } from 'lucide-react';
import { useGrowthReactor } from '@/hooks/analytics/use-growth-reactor';
import { usePulseReactor } from '@/hooks/analytics/use-pulse-reactor';
import { useRoutesReactor } from '@/hooks/analytics/use-routes-reactor';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

interface AdminStrategicVisualizerProps {
  country: string;
}

/**
 * @component AdminStrategicVisualizer
 * @description THE MASTER COCKPIT (SC-616 STABILIZED)
 * Rebuilt to provide instant visual decision support with Temporal Fix.
 * [SC-616]: Visual Stabilization Layer (Anti-CLS) applied.
 */
export function AdminStrategicVisualizer({ country }: AdminStrategicVisualizerProps) {
  const [mounted, setMounted] = useState(false);
  
  // High-Speed Data Acquisition (Parallel reactors)
  const { growth, loading: loadGrowth } = useGrowthReactor(country);
  const { dailyVolume, loading: loadPulse } = usePulseReactor(country);
  const { routes, loading: loadRoutes } = useRoutesReactor(country);

  useEffect(() => {
    setMounted(true);
  }, []);

  const COLORS = ['#beae77', '#632139', '#3b82f6', '#22c55e', '#f59e0b'];

  // [SC-616] Visual Stabilization Layer: Enforce height to prevent layout shift
  const CHART_HEIGHT = "h-[450px]"; 

  if (!mounted) {
      return <Skeleton className="h-[500px] w-full rounded-2xl" />;
  }

  return (
    <Card className="border-primary/10 shadow-2xl overflow-hidden bg-card/50 backdrop-blur-md animate-in fade-in duration-700 relative z-10">
      <CardHeader className="bg-muted/30 border-b p-6 flex flex-row items-center justify-between">
            <div>
                <CardTitle className="text-xl font-black flex items-center gap-2">
                    <Activity className="h-6 w-6 text-primary animate-pulse" />
                    مركز الاستخبارات الإستراتيجية
                </CardTitle>
                <CardDescription>الرؤية البصرية الشاملة: {country === 'all' ? 'النطاق العالمي' : country}</CardDescription>
            </div>
            <div className="bg-primary/10 px-4 py-1.5 rounded-full text-[10px] font-bold text-primary flex items-center gap-2 border border-primary/20">
                <Info className="h-3 w-3" /> SOVEREIGN ANALYTICS
            </div>
      </CardHeader>
      
      <CardContent className="p-6">
        <Tabs defaultValue="growth" className="space-y-8">
          {/* Integrated Control Bar */}
          <TabsList className="bg-background border p-1 h-14 w-full grid grid-cols-3 shadow-sm rounded-xl">
            <TabsTrigger value="growth" className="h-full font-bold gap-2 text-xs md:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all duration-300">
                <TrendingUp className="h-4 w-4" /> <span className="hidden md:inline">نمو القلعة</span>
            </TabsTrigger>
            <TabsTrigger value="routes" className="h-full font-bold gap-2 text-xs md:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all duration-300">
                <MapPin className="h-4 w-4" /> <span className="hidden md:inline">حيوية المسارات</span>
            </TabsTrigger>
            <TabsTrigger value="daily" className="h-full font-bold gap-2 text-xs md:text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all duration-300">
                <Zap className="h-4 w-4" /> <span className="hidden md:inline">النبض اليومي</span>
            </TabsTrigger>
          </TabsList>

          {/* 📈 TAB 1: GROWTH (Stabilized) */}
          <TabsContent value="growth" className="animate-in slide-in-from-bottom-4 duration-500">
            {loadGrowth ? (
                <div className={`${CHART_HEIGHT} w-full flex flex-col items-center justify-center bg-muted/5 rounded-xl border border-dashed border-muted`}>
                    <Loader2 className="h-10 w-10 animate-spin text-primary/50" />
                    <p className="text-xs font-bold mt-4 text-muted-foreground animate-pulse">جاري مزامنة النطاق الزمني...</p>
                </div>
            ) : (
                <div className={`${CHART_HEIGHT} w-full`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={growth} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorUsersMain" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#beae77" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#beae77" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorTripsMain" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#632139" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#632139" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="name" stroke="#888" fontSize={12} tickLine={false} axisLine={false} dy={10} />
                      <YAxis stroke="#888" fontSize={12} tickLine={false} axisLine={false} dx={-10} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1F0A10', border: '1px solid #beae77', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}
                        itemStyle={{ fontWeight: 'bold' }}
                      />
                      <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px', fontWeight: 'bold' }}/>
                      <Area type="monotone" dataKey="users" name="الجمهور" stroke="#beae77" strokeWidth={4} fillOpacity={1} fill="url(#colorUsersMain)" animationDuration={1500} />
                      <Area type="monotone" dataKey="trips" name="الرحلات" stroke="#632139" strokeWidth={4} fillOpacity={1} fill="url(#colorTripsMain)" animationDuration={2000} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
            )}
          </TabsContent>

          {/* 🗺️ TAB 2: ROUTES (Stabilized) */}
          <TabsContent value="routes" className="grid md:grid-cols-2 gap-12 items-center animate-in zoom-in-95 duration-500">
            {loadRoutes ? (
                <div className="col-span-2 h-[450px] flex items-center justify-center opacity-20"><Loader2 className="h-12 w-12 animate-spin" /></div>
            ) : (
                <>
                    <div className="h-[350px] relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={routes}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={80}
                                    outerRadius={120}
                                    paddingAngle={8}
                                    dataKey="value"
                                    animationBegin={0}
                                    animationDuration={1500}
                                >
                                    {routes.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="rgba(0,0,0,0.2)" strokeWidth={2} />
                                    ))}
                                </Pie>
                                <Tooltip contentStyle={{ backgroundColor: '#1F0A10', border: '1px solid #beae77', borderRadius: '12px' }} />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-4xl font-black text-primary">{routes.reduce((a, b) => a + b.value, 0)}</span>
                            <span className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">إجمالي الميدان</span>
                        </div>
                    </div>
                    
                    <div className="space-y-4">
                        <h4 className="font-black text-lg border-b pb-4 mb-4 text-primary uppercase tracking-widest flex items-center gap-2">
                            <MapPin className="h-5 w-5" /> المسارات الأكثر حيوية
                        </h4>
                        {routes.length > 0 ? routes.map((route, i) => (
                            <div key={i} className="flex items-center justify-between p-4 bg-muted/20 rounded-xl hover:bg-muted/40 transition-all cursor-default border border-transparent hover:border-primary/20">
                                <div className="flex items-center gap-3">
                                    <div className="w-3 h-3 rounded-full shadow-[0_0_10px_rgba(0,0,0,0.2)]" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                                    <span className="text-sm font-black">{route.name}</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="h-1.5 w-24 bg-muted rounded-full overflow-hidden hidden sm:block">
                                        <div className="h-full bg-primary" style={{ width: `${(route.value / routes[0].value) * 100}%` }} />
                                    </div>
                                    <Badge variant="outline" className="font-mono font-black text-primary border-primary/20 bg-primary/5">{route.value}</Badge>
                                </div>
                            </div>
                        )) : <div className="text-center text-muted-foreground p-10 font-bold">لا توجد بيانات كافية للتحليل.</div>}
                    </div>
                </>
            )}
          </TabsContent>

          {/* ⚡ TAB 3: PULSE (Stabilized) */}
          <TabsContent value="daily" className="animate-in slide-in-from-left-4 duration-500">
            {loadPulse ? (
                <div className="h-[450px] flex items-center justify-center opacity-30"><Loader2 className="h-10 w-10 animate-spin" /></div>
            ) : (
                <div className="h-[450px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dailyVolume} margin={{ top: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                            <XAxis dataKey="name" stroke="#888" fontSize={12} tickLine={false} axisLine={false} dy={10} />
                            <YAxis stroke="#888" fontSize={12} tickLine={false} axisLine={false} dx={-10} />
                            <Tooltip 
                                cursor={{fill: 'rgba(255,255,255,0.05)'}}
                                contentStyle={{ backgroundColor: '#1F0A10', border: '1px solid #beae77', borderRadius: '12px' }}
                            />
                            <Bar dataKey="trips" fill="#beae77" radius={[10, 10, 0, 0]} barSize={60} name="الرحلات المجدولة">
                                {dailyVolume.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.trips > 0 ? '#beae77' : '#333'} className="hover:opacity-80 transition-opacity" />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
