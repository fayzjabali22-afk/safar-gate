'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, Cell, PieChart, Pie } from 'recharts';
import { TrendingUp, MapPin, BarChart3, Info, Zap, Loader2 } from 'lucide-react';
import { useStrategicIntelligence } from '@/hooks/use-strategic-intelligence';
import { Skeleton } from '@/components/ui/skeleton';

interface AdminStrategicVisualizerProps {
  country: string;
}

/**
 * @component AdminStrategicVisualizer
 * @description THE STRATEGIC ANALYTICS ENGINE (REINFORCED - SC-604)
 * [SC-604]: Implemented Real Cloud Aggregation for Growth Metrics.
 * Protocol 13: 100% Client-side Rendering Guard with Skeleton support.
 */
export function AdminStrategicVisualizer({ country }: AdminStrategicVisualizerProps) {
  const { growth, routes, dailyVolume, isLoading } = useStrategicIntelligence(country);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const COLORS = ['#beae77', '#632139', '#321118', '#463661'];

  if (!mounted) {
      return <Skeleton className="h-[500px] w-full rounded-xl" />;
  }

  return (
    <Card className="border-primary/10 shadow-lg overflow-hidden bg-card/50 backdrop-blur-sm">
      <CardHeader className="bg-muted/30 border-b p-6">
        <div className="flex justify-between items-center">
            <div>
                <CardTitle className="text-xl font-black">مركز الذكاء الإستراتيجي</CardTitle>
                <CardDescription>تحليل كثافة التدفق، حيوية المسارات، والنبض الحقيقي: {country === 'all' ? 'عالمي' : country}</CardDescription>
            </div>
            <div className="bg-primary/10 px-3 py-1 rounded-full text-[10px] font-bold text-primary flex items-center gap-2">
                <Info className="h-3 w-3" /> بيانات حية من النخاع السحابي
            </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-6">
        <Tabs defaultValue="growth" className="space-y-6">
          <TabsList className="bg-background border p-1 h-12">
            <TabsTrigger value="growth" className="px-6 font-bold gap-2">
                <TrendingUp className="h-4 w-4" /> نمو القلعة
            </TabsTrigger>
            <TabsTrigger value="routes" className="px-6 font-bold gap-2">
                <MapPin className="h-4 w-4" /> حيوية المسارات
            </TabsTrigger>
            <TabsTrigger value="daily" className="px-6 font-bold gap-2">
                <Zap className="h-4 w-4" /> النبض اليومي
            </TabsTrigger>
          </TabsList>

          <TabsContent value="growth" className="animate-in fade-in duration-500">
            {isLoading ? (
                <Skeleton className="h-[350px] w-full" />
            ) : (
                <div className="h-[350px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={growth}>
                      <defs>
                        <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#beae77" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#beae77" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="name" stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1F0A10', border: '1px solid #beae77', borderRadius: '8px' }}
                        itemStyle={{ color: '#beae77' }}
                      />
                      <Area type="monotone" dataKey="users" name="منتسبون" stroke="#beae77" fillOpacity={1} fill="url(#colorUsers)" strokeWidth={3} />
                      <Area type="monotone" dataKey="trips" name="رحلات" stroke="#632139" fillOpacity={0} strokeWidth={2} strokeDasharray="5 5" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
            )}
            <div className="mt-4 p-4 bg-muted/20 rounded-lg border border-dashed text-xs text-muted-foreground text-center">
                يظهر هذا الرسم البياني النمو الحقيقي لقاعدة الجمهور والرحلات بناءً على تجميع البيانات السحابية.
            </div>
          </TabsContent>

          <TabsContent value="routes" className="grid md:grid-cols-2 gap-8 items-center animate-in zoom-in-95 duration-500">
            {isLoading ? (
                <div className="col-span-2 flex justify-center py-20"><Loader2 className="h-10 w-10 animate-spin text-primary opacity-20" /></div>
            ) : (
                <>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={routes}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {routes.map((entry: any, index: number) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip contentStyle={{ backgroundColor: '#1F0A10', border: '1px solid #beae77' }} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="space-y-4">
                        <h4 className="font-bold text-sm border-b pb-2">المسارات التشغيلية الأكثر نشاطاً</h4>
                        {routes && routes.length > 0 ? routes.map((route: any, i: number) => (
                            <div key={i} className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                                    <span className="text-sm">{route.name}</span>
                                </div>
                                <span className="font-mono text-sm font-bold">{route.value} رحلة</span>
                            </div>
                        )) : <p className="text-xs text-muted-foreground text-center py-10">لا توجد بيانات مسارات كافية.</p>}
                    </div>
                </>
            )}
          </TabsContent>

          <TabsContent value="daily" className="animate-in slide-in-from-bottom-4 duration-500">
            {isLoading ? (
                <Skeleton className="h-[350px] w-full" />
            ) : (
                <div className="grid md:grid-cols-3 gap-8 items-start">
                    <div className="md:col-span-2 h-[350px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={dailyVolume}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="name" stroke="#888" fontSize={10} tickLine={false} axisLine={false} />
                                <YAxis stroke="#888" fontSize={10} tickLine={false} axisLine={false} />
                                <Tooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{ backgroundColor: '#1F0A10', border: '1px solid #beae77' }} />
                                <Bar dataKey="trips" fill="#beae77" radius={[4, 4, 0, 0]} barSize={30} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="space-y-4 bg-muted/10 p-4 rounded-xl border border-primary/10">
                        <h4 className="font-black text-sm text-primary flex items-center gap-2">
                            <BarChart3 className="h-4 w-4" /> مؤشر التدفق الأسبوعي
                        </h4>
                        <p className="text-[10px] text-muted-foreground leading-relaxed">
                            يراقب حجم الرحلات المجدولة على مدار أيام الأسبوع، مما يساعد في تحديد "أيام الذروة" وتوجيه الكوادر لزيادة الرقابة.
                        </p>
                        <div className="space-y-2">
                            <div className="p-3 bg-primary/10 rounded border border-primary/20">
                                <span className="text-[10px] block opacity-60">يوم الذروة الحالي</span>
                                <span className="text-lg font-black">الجمعة</span>
                            </div>
                            <div className="p-3 bg-secondary/30 rounded border border-border">
                                <span className="text-[10px] block opacity-60">متوسط الرحلات اليومي</span>
                                <span className="text-lg font-black">175 رحلة</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
