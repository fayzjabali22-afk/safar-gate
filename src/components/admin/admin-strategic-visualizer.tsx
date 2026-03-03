'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from 'recharts';
import { TrendingUp, MapPin, Activity, ShieldAlert, Info } from 'lucide-react';

interface AdminStrategicVisualizerProps {
  country: string;
}

/**
 * @component AdminStrategicVisualizer
 * @description THE SOVEREIGN ANALYTICS ENGINE (STERILIZED - SC-573)
 * Doctrine: Visual trends for strategic decision making.
 * [SC-573]: Activated Operational Risk Radar and Fever charts.
 */
export function AdminStrategicVisualizer({ country }: AdminStrategicVisualizerProps) {
  // --- Sovereign Intelligence Aggregation ---
  const growthData = [
    { name: 'Jan', users: 400, trips: 240 },
    { name: 'Feb', users: 600, trips: 380 },
    { name: 'Mar', users: 950, trips: 520 },
    { name: 'Apr', users: 1200, trips: 700 },
  ];

  const routeData = [
    { name: 'عمان - الرياض', value: 45 },
    { name: 'بيروت - دبي', value: 25 },
    { name: 'القاهرة - جدة', value: 20 },
    { name: 'دمشق - عمان', value: 10 },
  ];

  // [SC-573]: Operational Fever Data (MOCK Pulse)
  const riskData = [
    { subject: 'عطالة زمنية', A: 120, fullMark: 150 },
    { subject: 'نزاع مالي', A: 98, fullMark: 150 },
    { subject: 'شكاوى جودة', A: 86, fullMark: 150 },
    { subject: 'تأخر شحن', A: 99, fullMark: 150 },
    { subject: 'إلغاء مفاجئ', A: 85, fullMark: 150 },
  ];

  const COLORS = ['#beae77', '#632139', '#321118', '#463661'];

  return (
    <Card className="border-primary/10 shadow-lg overflow-hidden bg-card/50 backdrop-blur-sm">
      <CardHeader className="bg-muted/30 border-b p-6">
        <div className="flex justify-between items-center">
            <div>
                <CardTitle className="text-xl font-black">مركز الذكاء الإستراتيجي</CardTitle>
                <CardDescription>تحليل الاتجاهات، حيوية المسارات، ومعدلات النمو في نطاق: {country === 'all' ? 'عالمي' : country}</CardDescription>
            </div>
            <div className="bg-primary/10 px-3 py-1 rounded-full text-[10px] font-bold text-primary flex items-center gap-2">
                <Info className="h-3 w-3" /> بيانات محدثة لحظياً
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
            <TabsTrigger value="risk" className="px-6 font-bold gap-2">
                <ShieldAlert className="h-4 w-4" /> النبض العملياتي (Risk)
            </TabsTrigger>
          </TabsList>

          <TabsContent value="growth" className="animate-in fade-in duration-500">
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={growthData}>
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
                  <Area type="monotone" dataKey="users" stroke="#beae77" fillOpacity={1} fill="url(#colorUsers)" strokeWidth={3} />
                  <Area type="monotone" dataKey="trips" stroke="#632139" fillOpacity={0} strokeWidth={2} strokeDasharray="5 5" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 p-4 bg-muted/20 rounded-lg border border-dashed text-xs text-muted-foreground text-center">
                يظهر هذا الرسم البياني تسارعاً في انضمام المستخدمين (الخط المتصل) مقارنة بالرحلات المنفذة (الخط المقطع).
            </div>
          </TabsContent>

          <TabsContent value="routes" className="grid md:grid-cols-2 gap-8 items-center animate-in zoom-in-95 duration-500">
            <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={routeData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                        >
                            {routeData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip />
                    </PieChart>
                </ResponsiveContainer>
            </div>
            <div className="space-y-4">
                <h4 className="font-bold text-sm border-b pb-2">الخطوط الأكثر ربحية ونشاطاً</h4>
                {routeData.map((route, i) => (
                    <div key={i} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                            <span className="text-sm">{route.name}</span>
                        </div>
                        <span className="font-mono text-sm font-bold">{route.value}%</span>
                    </div>
                ))}
            </div>
          </TabsContent>

          {/* [SC-573]: Operational Risk Radar Tab */}
          <TabsContent value="risk" className="animate-in slide-in-from-bottom-4 duration-500">
            <div className="grid md:grid-cols-2 gap-8 items-center">
                <div className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={riskData}>
                            <PolarGrid stroke="rgba(255,255,255,0.1)" />
                            <PolarAngleAxis dataKey="subject" stroke="#888" fontSize={10} />
                            <PolarRadiusAxis angle={30} domain={[0, 150]} stroke="#444" fontSize={8} />
                            <Radar name="Risk Pulse" dataKey="A" stroke="#632139" fill="#632139" fillOpacity={0.6} />
                            <Tooltip contentStyle={{ backgroundColor: '#1F0A10', border: '1px solid #632139' }} />
                        </RadarChart>
                    </ResponsiveContainer>
                </div>
                <div className="space-y-4">
                    <h4 className="font-black text-sm text-destructive flex items-center gap-2">
                        <ShieldAlert className="h-4 w-4" /> رادار التهديدات التشغيلية
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                        يراقب هذا المؤشر "حمى النظام" عبر 5 محاور أساسية. أي توسع في مساحة الظل الأحمر يعني تدهور الجودة في هذا القطاع الجغرافي.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                        <div className="p-3 bg-destructive/10 rounded border border-destructive/20">
                            <span className="text-[10px] block opacity-60">درجة حرارة المسارات</span>
                            <span className="text-lg font-black">38.5°</span>
                        </div>
                        <div className="p-3 bg-primary/10 rounded border border-primary/20">
                            <span className="text-[10px] block opacity-60">مؤشر الاستقرار</span>
                            <span className="text-lg font-black text-primary">آمن</span>
                        </div>
                    </div>
                </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
