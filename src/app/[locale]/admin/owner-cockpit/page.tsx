
'use client';

/**
 * @page OwnerCockpit
 * @description THE SOVEREIGN HUD (STERILIZED - V1.0 - SCR-897)
 * The tactical command center for the Owner.
 * Protocol 13: Sovereign Visuals (Gold & Black).
 * Protocol 88: Fed by useOwnerIntelligence.
 */

import { useOwnerIntelligence } from '@/hooks/use-owner-intelligence';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
    Zap, Users, Ship, Briefcase, 
    Search, ShieldCheck, RefreshCw, 
    ArrowUpRight, Activity, Terminal,
    Database, AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { triggerHaptic, cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

export default function OwnerCockpitPage() {
    const { counters, isLoading, refreshPulse } = useOwnerIntelligence();
    const [searchQuery, setSearchQuery] = useState('');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchQuery) return;
        triggerHaptic('light');
        console.log(`[Atomic Radar] Snipping target: ${searchQuery}`);
        // Future: Direct navigation to judicial files via Atomic ID
    };

    const stats = [
        { label: 'المنتسبون', value: counters?.travelersCount, icon: Users, color: 'text-blue-400', prefix: 'T-26' },
        { label: 'النواقل', value: counters?.carriersCount, icon: Ship, color: 'text-amber-400', prefix: 'C-26' },
        { label: 'الوكلاء', value: counters?.agentsCount, icon: Briefcase, color: 'text-emerald-400', prefix: 'A-26' },
        { label: 'الرحلات', value: counters?.tripsCount, icon: Zap, color: 'text-purple-400', prefix: 'TRP' },
    ];

    return (
        <div className="space-y-8 animate-in fade-in duration-1000 p-2 md:p-6" dir="rtl">
            
            {/* --- COMMAND HEADER --- */}
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-primary/20 pb-8">
                <div className="space-y-2">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-primary/10 rounded-2xl border border-primary/20 shadow-[0_0_15px_rgba(190,174,119,0.1)]">
                            <Terminal className="h-8 w-8 text-primary animate-pulse" />
                        </div>
                        <div>
                            <h1 className="text-4xl font-black tracking-tighter text-foreground uppercase italic">قمرة قيادة المالك</h1>
                            <div className="flex items-center gap-2">
                                <Badge variant="outline" className="bg-black text-[8px] font-mono text-primary border-primary/30 uppercase tracking-[0.2em] px-3">Sovereign HUD v1.0</Badge>
                                <span className="text-[10px] font-bold text-muted-foreground italic">النخاع الاستراتيجي للقلعة</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => { triggerHaptic('success'); refreshPulse(); }}
                        className="h-12 border-primary/20 bg-background hover:bg-primary/5 font-black gap-2 px-6 rounded-2xl"
                    >
                        <RefreshCw className={cn("h-4 w-4 text-primary", isLoading && "animate-spin")} />
                        تحديث النبض
                    </Button>
                    <div className="h-12 px-6 bg-primary text-black flex items-center justify-center rounded-2xl shadow-[0_0_20px_rgba(190,174,119,0.3)] font-black text-xs gap-2">
                        <ShieldCheck className="h-5 w-5" />
                        السيادة مفعلة
                    </div>
                </div>
            </header>

            {/* --- ATOMIC RADAR HUD --- */}
            <section className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-purple-600/20 rounded-[2.5rem] blur opacity-25 group-hover:opacity-50 transition duration-1000" />
                <Card className="bg-black/80 backdrop-blur-3xl border-primary/20 shadow-2xl rounded-[2.5rem] overflow-hidden relative z-10">
                    <CardContent className="p-8">
                        <form onSubmit={handleSearch} className="flex flex-col md:flex-row items-center gap-6">
                            <div className="flex items-center gap-4 text-primary shrink-0">
                                <Search className="h-8 w-8" />
                                <h3 className="text-xl font-black tracking-widest uppercase italic">الرادار الذري</h3>
                            </div>
                            <div className="flex-1 w-full relative">
                                <Input 
                                    placeholder="أدخل الرقم الذري للهوية أو الرحلة (مثال: BKG-77123)..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value.toUpperCase())}
                                    className="h-16 bg-white/5 border-primary/30 rounded-2xl text-xl font-mono text-center tracking-[0.2em] focus:ring-primary/50 text-white"
                                />
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none opacity-30">
                                    <span className="text-[8px] font-black uppercase tracking-widest text-primary">Sovereign Snipe</span>
                                    <ArrowUpRight className="h-4 w-4 text-primary" />
                                </div>
                            </div>
                            <Button type="submit" className="h-16 w-full md:w-48 rounded-2xl font-black text-lg gap-2 shadow-xl shadow-primary/10">
                                قنص الهدف
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </section>

            {/* --- THE SOVEREIGN GRID --- */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, i) => (
                    <Card key={i} className="bg-card border-primary/10 shadow-xl rounded-[2rem] hover:border-primary/40 transition-all group overflow-hidden relative">
                        <div className="absolute top-0 left-0 w-1 h-full bg-primary opacity-30 group-hover:opacity-100 transition-opacity" />
                        <CardContent className="p-6 space-y-4">
                            <div className="flex justify-between items-start">
                                <div className="p-3 bg-muted rounded-2xl shadow-inner group-hover:scale-110 transition-transform">
                                    <stat.icon className={cn("h-6 w-6", stat.color)} />
                                </div>
                                <Badge variant="outline" className="font-mono text-[10px] border-primary/20 opacity-50">{stat.prefix}</Badge>
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">{stat.label}</p>
                                {isLoading ? (
                                    <Skeleton className="h-10 w-24 bg-muted mt-2" />
                                ) : (
                                    <h3 className="text-4xl font-black text-foreground mt-1 tracking-tighter">
                                        {stat.value?.toLocaleString()}
                                    </h3>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* --- SYSTEM PULSE MONITOR --- */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2 bg-card border-primary/10 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col">
                    <CardHeader className="bg-muted/30 border-b border-primary/5 p-6">
                        <CardTitle className="text-sm font-black flex items-center gap-2">
                            <Activity className="h-4 w-4 text-primary" />
                            مؤشر الحيوية المركزية (System Vitality)
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 p-8 flex items-center justify-center text-center">
                        <div className="space-y-4 opacity-30 grayscale filter">
                            <Database className="h-20 w-20 mx-auto text-primary" />
                            <p className="text-xs font-bold max-w-xs mx-auto leading-relaxed">
                                محرك الرؤية الشاملة يحلل البيانات الميدانية. سيتم حقن المخططات البيانية في النبضة القادمة.
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-primary/5 border-primary/20 rounded-[2.5rem] shadow-xl p-8 flex flex-col justify-center items-center text-center gap-6">
                    <div className="bg-primary/10 p-6 rounded-full border border-primary/30">
                        <AlertCircle className="h-12 w-12 text-primary animate-bounce" />
                    </div>
                    <div className="space-y-2">
                        <h4 className="text-lg font-black text-primary uppercase italic tracking-widest">ميثاق المالك</h4>
                        <p className="text-[10px] text-muted-foreground leading-relaxed font-bold">
                            أنت ترى الآن "الحقيقة المجردة" للنظام. كل رقم هنا موثق سحابياً بذرية مطلقة. تلاعب الموظفين مستحيل، والخطأ البشري معدوم.
                        </p>
                    </div>
                    <div className="w-full h-px bg-primary/20" />
                    <p className="text-[8px] font-mono text-primary/40 uppercase tracking-[0.3em]">Safar Gate - Sovereign Shield Active</p>
                </Card>
            </div>

        </div>
    );
}
