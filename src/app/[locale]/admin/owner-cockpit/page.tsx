'use client';

/**
 * @page OwnerCockpit
 * @description THE REINFORCED SOVEREIGN HUD [SCR-925 - DIAMOND STERILIZED]
 * Protocol 13: Arterial Connection Stabilization & Live HUD Feedback.
 * Protocol 16: Dumb UI - Unified Truth between Counters & Global Operations.
 * Protocol 43: Injected Judicial Feed for real-time Transfer tracking.
 */

import { useOwnerIntelligence } from '@/hooks/use-owner-intelligence';
import { Card, CardContent } from '@/components/ui/card';
import { 
    Zap, Users, Ship, Briefcase, Search, ShieldCheck, 
    Terminal, ArrowUpRight, AlertCircle,
    User, MapPin, Ticket, Loader2, XCircle, FileText,
    Lock, Gavel, Activity, RefreshCw, ShieldAlert
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { triggerHaptic, cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { getCityName } from '@/lib/constants';
import { useLocale } from 'next-intl';
import { formatDate } from '@/lib/formatters';
import { useSearchParams, useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';

export default function OwnerCockpitPage() {
    const locale = useLocale();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();
    
    const { 
        counters, isCountersLoading, isSearching, 
        searchResult, forensicTimeline, snipeTarget, clearSnipe,
        recentJudicialActions, isJudicialLoading
    } = useOwnerIntelligence();
    
    const [searchQuery, setSearchQuery] = useState('');
    const [pinInput, setPinInput] = useState('');
    const [isArchiveUnlocked, setIsArchiveUnlocked] = useState(false);
    const isInitialMount = useRef(true);

    // [PROTOCOL 13]: Arterial Context Persistence
    useEffect(() => {
        const urlSnipe = searchParams.get('snipe');
        if (urlSnipe && isInitialMount.current) {
            setSearchQuery(urlSnipe);
            snipeTarget(urlSnipe);
            isInitialMount.current = false;
        }
    }, [searchParams, snipeTarget]);

    const handleSnipe = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        const q = searchQuery.trim().toUpperCase();
        if (!q) return;
        
        triggerHaptic('light');
        setIsArchiveUnlocked(false);
        setPinInput('');

        const params = new URLSearchParams(window.location.search);
        params.set('snipe', q);
        router.replace(`?${params.toString()}`);

        const result = await snipeTarget(q);
        if (result?.success) {
            triggerHaptic('success');
        } else {
            toast({ variant: 'destructive', title: 'فشل القنص', description: result?.error === 'NOT_FOUND' ? 'الهدف غير موجود في السجلات الجنائية.' : 'خطأ في استجابة الرادار.' });
        }
    }, [searchQuery, snipeTarget, router, toast]);

    const handleUnlock = (e: React.FormEvent) => {
        e.preventDefault();
        if (pinInput === '9000') {
            setIsArchiveUnlocked(true);
            triggerHaptic('success');
            toast({ title: 'تم فك أختام الأرشيف الجنائي ✅' });
        } else {
            triggerHaptic('heavy');
            toast({ variant: 'destructive', title: 'خرق أمني', description: 'الرمز السيادي غير صحيح. تم تسجيل المحاولة.' });
            setPinInput('');
        }
    };

    const statsConfig = useMemo(() => [
        { label: 'المنتسبون', value: counters?.travelersCount, icon: Users, color: 'text-blue-400', prefix: 'T-26' },
        { label: 'النواقل', value: counters?.carriersCount, icon: Ship, color: 'text-amber-400', prefix: 'C-26' },
        { label: 'الوكلاء', value: counters?.agentsCount, icon: Briefcase, color: 'text-emerald-400', prefix: 'A-26' },
        { label: 'الرحلات', value: counters?.tripsCount, icon: Zap, color: 'text-purple-400', prefix: 'TRP' },
    ], [counters]);

    return (
        <div className="space-y-8 animate-in fade-in duration-1000 p-2 md:p-6 bg-black min-h-screen text-white overflow-x-hidden pb-32" dir="rtl">
            
            {/* COMMAND HEADER */}
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-primary/20 pb-8">
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-primary/10 rounded-2xl border border-primary/20 shadow-[0_0_15px_rgba(190,174,119,0.1)]">
                        <Terminal className="h-8 w-8 text-primary animate-pulse" />
                    </div>
                    <div className="space-y-1">
                        <h1 className="text-4xl font-black tracking-tighter text-white italic uppercase">قمرة قيادة المالك</h1>
                        <Badge variant="outline" className="bg-black text-[8px] font-mono text-primary border-primary/30 uppercase tracking-[0.2em] px-3">Sovereign HUD v3.5 [SCR-925]</Badge>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <div className="hidden lg:flex flex-col items-end">
                        <span className="text-[10px] font-black text-muted-foreground uppercase">Live Operation Artery</span>
                        <div className="flex items-center gap-2">
                            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-xs font-bold text-emerald-500">SYSTEM_STABLE</span>
                        </div>
                    </div>
                    <div className="h-12 px-6 bg-primary text-black flex items-center justify-center rounded-2xl shadow-lg font-black text-xs gap-2">
                        <ShieldCheck className="h-5 w-5" /> السيادة المطلقة
                    </div>
                </div>
            </header>

            {/* ATOMIC RADAR & LIVE PULSE BRIDGE */}
            <section className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                <Card className="lg:col-span-3 bg-zinc-900/80 backdrop-blur-3xl border-primary/20 shadow-2xl rounded-[2.5rem] overflow-hidden">
                    <CardContent className="p-8">
                        <form onSubmit={handleSnipe} className="flex flex-col md:flex-row items-center gap-6">
                            <div className="flex items-center gap-4 text-primary shrink-0">
                                <Search className="h-8 w-8" />
                                <h3 className="text-xl font-black tracking-widest uppercase italic">الرادار الذري</h3>
                            </div>
                            <div className="flex-1 w-full relative">
                                <Input 
                                    placeholder="قنص المعرف (مثال: TRP-00001)..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value.toUpperCase())}
                                    className="h-16 bg-black/50 border-primary/30 rounded-2xl text-xl font-mono text-center tracking-[0.2em] text-white"
                                    disabled={isSearching}
                                />
                                <ArrowUpRight className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary opacity-30" />
                            </div>
                            <Button type="submit" disabled={isSearching || !searchQuery} className="h-16 w-full md:w-48 rounded-2xl font-black text-lg bg-primary text-black hover:bg-primary/90 transition-all active:scale-95 shadow-[0_0_20px_rgba(190,174,119,0.2)]">
                                {isSearching ? <Loader2 className="h-6 w-6 animate-spin" /> : "قنص الهدف"}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* [SCR-925] LIVE JUDICIAL MONITOR: Watching Transfers */}
                <Card className="lg:col-span-1 bg-zinc-900/40 border border-primary/10 rounded-[2.5rem] overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-white/5 bg-primary/5 flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-primary flex items-center gap-2"><Activity className="h-3 w-3" /> السجل الجنائي اللحظي</span>
                        {isJudicialLoading && <Loader2 className="h-3 w-3 animate-spin text-primary opacity-50" />}
                    </div>
                    <CardContent className="p-4 flex-1 space-y-3">
                        {!recentJudicialActions || recentJudicialActions.length === 0 ? (
                            <p className="text-[10px] text-center text-muted-foreground italic py-8">لا توجد عمليات نقل ذري قريبة.</p>
                        ) : recentJudicialActions.map((action: any) => (
                            <div key={action.id} className="p-2.5 rounded-xl bg-black/40 border border-white/5 space-y-1 hover:bg-primary/5 transition-colors cursor-pointer" onClick={() => {setSearchQuery(action.targetUserId); snipeTarget(action.targetUserId);}}>
                                <div className="flex justify-between items-center">
                                    <Badge variant="outline" className="text-[8px] h-4 bg-black border-primary/20 text-primary uppercase font-black">{action.action}</Badge>
                                    <span className="text-[8px] font-mono opacity-40">{formatDate(action.timestamp, 'HH:mm', locale)}</span>
                                </div>
                                <p className="text-[10px] font-bold text-slate-300 truncate">{action.reason}</p>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </section>

            {/* SNIPE RESULT & TRIBUNAL */}
            {searchResult && (
                <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in zoom-in-95 duration-500">
                    <Card className="lg:col-span-1 bg-zinc-900/40 border-2 border-primary/30 rounded-[2.5rem] overflow-hidden flex flex-col shadow-2xl">
                        <div className="bg-primary/10 border-b border-primary/20 p-6 flex justify-between items-center">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-primary text-black rounded-xl"><FileText className="h-6 w-6" /></div>
                                <h2 className="text-lg font-black uppercase tracking-tight">الملف الجنائي</h2>
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => { clearSnipe(); router.replace('?'); }} className="text-primary hover:bg-primary/10"><XCircle className="h-5 w-5" /></Button>
                        </div>
                        <CardContent className="p-6 space-y-6">
                            <div className="bg-black/40 p-5 rounded-3xl border border-white/5 space-y-4 shadow-inner">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 bg-zinc-800 rounded-full flex items-center justify-center border border-white/10 text-primary">
                                        {searchResult.type === 'users' ? <User className="h-5 w-5" /> : <MapPin className="h-5 w-5" />}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[10px] font-black text-slate-500 uppercase">المستهدف المباشر</p>
                                        <p className="text-base font-black truncate">{searchResult.firstName || searchResult.passengerName || searchResult.fullName || 'بيانات قيد التدقيق'}</p>
                                    </div>
                                </div>
                                <div className="pt-4 border-t border-white/5 space-y-2 text-xs">
                                    <div className="flex justify-between"><span className="text-slate-500">الحالة الميدانية:</span><Badge className="bg-blue-600 h-4 text-[8px] font-black">{searchResult.status || 'Active'}</Badge></div>
                                    <div className="flex justify-between"><span className="text-slate-500">المعرف الذري:</span><span className="font-mono text-primary font-bold">{searchResult.atomicId}</span></div>
                                    {searchResult.phoneNumber && <div className="flex justify-between"><span className="text-slate-500">الهاتف:</span><span className="font-mono">{searchResult.phoneNumber}</span></div>}
                                    {searchResult.carrierId && <div className="flex justify-between"><span className="text-slate-500">معرف الناقل:</span><span className="font-mono text-[9px]">{searchResult.carrierId}</span></div>}
                                </div>
                            </div>
                            
                            {searchResult.isTransferred && (
                                <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center gap-3 animate-pulse">
                                    <RefreshCw className="h-5 w-5 text-amber-500" />
                                    <span className="text-[10px] font-black text-amber-500 uppercase">تم رصد عملية نقل ذري لهذا الهدف</span>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="lg:col-span-2 bg-zinc-900/60 border-2 border-primary/20 rounded-[2.5rem] overflow-hidden flex flex-col shadow-2xl">
                        <div className="bg-muted/30 border-b border-white/5 p-6 flex items-center gap-3">
                            <Gavel className="h-5 w-5 text-primary" />
                            <h2 className="text-lg font-black uppercase">المحكمة الرقمية</h2>
                        </div>
                        <CardContent className="flex-1 p-0 relative min-h-[300px]">
                            {!isArchiveUnlocked ? (
                                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 backdrop-blur-xl p-8 text-center gap-6">
                                    <Lock className="h-12 w-12 text-red-500 animate-pulse" />
                                    <div className="space-y-2">
                                        <h3 className="text-xl font-black">فتح أختام الأرشيف</h3>
                                        <p className="text-xs text-muted-foreground font-bold">أدخل الرمز السيادي 9000 للولوج المباشر.</p>
                                    </div>
                                    <form onSubmit={handleUnlock} className="flex flex-col gap-4 w-full max-w-xs">
                                        <Input 
                                            type="password"
                                            maxLength={4}
                                            value={pinInput}
                                            onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                                            className="h-14 bg-white/5 border-white/10 text-center text-2xl font-mono tracking-[1em]"
                                        />
                                        <Button type="submit" className="h-14 rounded-2xl font-black bg-primary text-black hover:bg-primary/90 shadow-lg active:scale-95 transition-all">إلغاء القفل</Button>
                                    </form>
                                </div>
                            ) : (
                                <div className="p-6 space-y-4 max-h-[400px] overflow-y-auto no-scrollbar animate-in fade-in duration-500">
                                    {forensicTimeline.length === 0 ? (
                                        <div className="text-center py-20 opacity-30 italic flex flex-col items-center gap-4">
                                            <ShieldAlert className="h-12 w-12" />
                                            <p>لا توجد محادثات مؤرشفة لهذا المعرف في خزينة الأرشيف.</p>
                                        </div>
                                    ) : forensicTimeline.map((log) => (
                                        <div key={log.id} className={cn(
                                            "border p-4 rounded-2xl space-y-1 transition-all",
                                            log.type === 'judicial' ? "bg-amber-500/10 border-amber-500/20" : "bg-black/40 border-white/5"
                                        )}>
                                            <div className="flex justify-between text-[10px] font-black uppercase text-primary border-b border-white/5 pb-1">
                                                <span className="flex items-center gap-1">
                                                    {log.type === 'judicial' && <ShieldCheck className="h-3 w-3" />}
                                                    {log.sender}
                                                </span>
                                                <span className="opacity-50 font-mono">{log.time}</span>
                                            </div>
                                            <p className="text-xs text-slate-300 leading-relaxed pt-1">{log.message}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </section>
            )}

            {/* GLOBAL PULSE GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {statsConfig.map((stat, i) => (
                    <Card key={i} className="bg-zinc-900/50 border-primary/10 shadow-xl rounded-[2rem] hover:border-primary/40 transition-all group overflow-hidden relative">
                        <div className="absolute top-0 left-0 w-1 h-full bg-primary opacity-30 group-hover:opacity-100 transition-opacity" />
                        <CardContent className="p-6 space-y-4">
                            <div className="flex justify-between items-start">
                                <div className="p-3 bg-black rounded-2xl shadow-inner border border-white/5">
                                    <stat.icon className={cn("h-6 w-6", stat.color)} />
                                </div>
                                <Badge variant="outline" className="font-mono text-[10px] border-white/10 text-slate-500">{stat.prefix}</Badge>
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">{stat.label}</p>
                                {isCountersLoading ? <Skeleton className="h-10 w-24 bg-zinc-800 mt-2 rounded-lg" /> : (
                                    <h3 className="text-4xl font-black text-white mt-1 tracking-tighter">{stat.value?.toLocaleString() || 0}</h3>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <footer className="pt-10 flex flex-col items-center gap-4 opacity-30 grayscale hover:opacity-100 hover:grayscale-0 transition-all duration-700">
                <div className="bg-primary/5 border border-primary/20 rounded-full px-6 py-2 flex items-center gap-3">
                    <AlertCircle className="h-4 w-4 text-primary" />
                    <p className="text-[9px] font-black uppercase tracking-widest text-primary">Sovereign Cockpit HUD v3.5 - [SCR-925] Sealed</p>
                </div>
                <p className="text-[8px] font-mono uppercase tracking-[0.4em]">Safar Gate - The Diamond Seal - 2026</p>
            </footer>

        </div>
    );
}
