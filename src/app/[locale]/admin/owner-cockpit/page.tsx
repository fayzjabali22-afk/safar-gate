'use client';

/**
 * @page OwnerCockpit
 * @description THE REINFORCED SOVEREIGN HUD (STERILIZED - V4.0 - SCR-899 FINAL)
 * [SCR-899]: Activated Forensic Tribunal (Chat Archive Decoder).
 * Protocol 13: Sovereign Visuals (Gold & Black).
 * Protocol 16: Performance Hygiene - Memoized parsers & handlers.
 * Protocol 88: Smart Artery Routing - Zero extra reads for archives.
 */

import { useOwnerIntelligence } from '@/hooks/use-owner-intelligence';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
    Zap, Users, Ship, Briefcase, Search, ShieldCheck, 
    Terminal, Activity, Database, ArrowUpRight, AlertCircle,
    User, MapPin, Ticket, Clock, Loader2, XCircle, FileText,
    MessageSquare, Lock, Unlock, Gavel
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useState, useCallback, useMemo, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { triggerHaptic, cn } from '@/lib/utils';
import { useFirestore } from '@/firebase';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { getCityName } from '@/lib/constants';
import { useLocale } from 'next-intl';
import { formatDate } from '@/lib/formatters';

export default function OwnerCockpitPage() {
    const firestore = useFirestore();
    const { toast } = useToast();
    const locale = useLocale();
    const { counters, isLoading } = useOwnerIntelligence();
    
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [searchResult, setSearchResult] = useState<any>(null);

    // [SCR-899]: Forensic Archive State
    const [pinInput, setPinInput] = useState('');
    const [isArchiveUnlocked, setIsArchiveUnlocked] = useState(false);

    // [PROTOCOL 55]: Reset archive lock on new target snipe
    useEffect(() => {
        setIsArchiveUnlocked(false);
        setPinInput('');
    }, [searchResult?.id]);

    // [PROTOCOL 88]: Smart Routing & Atomic Snipe Logic
    const handleSearch = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        const queryStr = searchQuery.trim().toUpperCase();
        if (!queryStr || !firestore) return;
        
        setIsSearching(true);
        setSearchResult(null);
        triggerHaptic('light');

        try {
            let collectionName = '';
            if (queryStr.startsWith('T-') || queryStr.startsWith('C-') || queryStr.startsWith('A-')) {
                collectionName = 'users';
            } else if (queryStr.startsWith('TRP-')) {
                collectionName = 'trips';
            } else if (queryStr.startsWith('BKG-')) {
                collectionName = 'bookings';
            }

            if (!collectionName) {
                throw new Error("تنسيق الرقم الذري غير معترف به جنائياً.");
            }

            const q = query(collection(firestore, collectionName), where('atomicId', '==', queryStr), limit(1));
            const snap = await getDocs(q);

            if (snap.empty) {
                toast({ variant: 'destructive', title: 'خارج نطاق التغطية', description: 'الهدف غير موجود في السجل الحالي.' });
            } else {
                setSearchResult({ 
                    id: snap.docs[0].id, 
                    type: collectionName,
                    ...snap.docs[0].data() 
                });
                triggerHaptic('success');
            }
        } catch (err: any) {
            console.error('[Radar Rupture]:', err);
            toast({ variant: 'destructive', title: 'خلل في الرادار', description: err.message });
        } finally {
            setIsSearching(false);
        }
    }, [searchQuery, firestore, toast]);

    // [SCR-899]: THE FORENSIC DECODER (SSOT)
    // Parses the compressed text blob into a readable timeline for the Sovereign HUD.
    const forensicLog = useMemo(() => {
        const rawArchive = searchResult?.chatArchive || searchResult?.tripChatArchive;
        if (!rawArchive) return [];
        
        return rawArchive.split('\n').filter((line: string) => line.trim() !== '').map((line: string, index: number) => {
            const timeMatch = line.match(/\[(.*?)\]/);
            const senderMatch = line.match(/\] (.*?):/);
            const content = line.split(': ').slice(1).join(': ');
            
            return {
                id: index,
                time: timeMatch ? timeMatch[1] : 'N/A',
                sender: senderMatch ? senderMatch[1] : 'System',
                message: content
            };
        });
    }, [searchResult]);

    // [PROTOCOL 16]: Memoized PIN verification logic
    const handleUnlockArchive = useCallback((e: React.FormEvent) => {
        e.preventDefault();
        if (pinInput === '9000') {
            setIsArchiveUnlocked(true);
            triggerHaptic('success');
            toast({ title: 'تم فك أختام الأرشيف الجنائي ✅' });
        } else {
            triggerHaptic('heavy');
            toast({ variant: 'destructive', title: 'خطر: خرق أمني', description: 'الرمز السيادي غير صحيح.' });
            setPinInput('');
        }
    }, [pinInput, toast]);

    const stats = useMemo(() => [
        { label: 'المنتسبون', value: counters?.travelersCount, icon: Users, color: 'text-blue-400', prefix: 'T-26' },
        { label: 'النواقل', value: counters?.carriersCount, icon: Ship, color: 'text-amber-400', prefix: 'C-26' },
        { label: 'الوكلاء', value: counters?.agentsCount, icon: Briefcase, color: 'text-emerald-400', prefix: 'A-26' },
        { label: 'الرحلات', value: counters?.tripsCount, icon: Zap, color: 'text-purple-400', prefix: 'TRP' },
    ], [counters]);

    return (
        <div className="space-y-8 animate-in fade-in duration-1000 p-2 md:p-6 bg-black min-h-screen text-white" dir="rtl">
            
            {/* --- COMMAND HEADER --- */}
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-primary/20 pb-8">
                <div className="space-y-2">
                    <div className="flex items-center gap-3">
                        <div className="p-3 bg-primary/10 rounded-2xl border border-primary/20 shadow-[0_0_15px_rgba(190,174,119,0.1)]">
                            <Terminal className="h-8 w-8 text-primary animate-pulse" />
                        </div>
                        <div>
                            <h1 className="text-4xl font-black tracking-tighter text-white uppercase italic">قمرة قيادة المالك</h1>
                            <div className="flex items-center gap-2">
                                <Badge variant="outline" className="bg-black text-[8px] font-mono text-primary border-primary/30 uppercase tracking-[0.2em] px-3">Sovereign HUD v4.0</Badge>
                                <span className="text-[10px] font-bold text-slate-500 italic">الرؤية الشاملة لليقين المطلق</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="h-12 px-6 bg-primary text-black flex items-center justify-center rounded-2xl shadow-[0_0_20px_rgba(190,174,119,0.3)] font-black text-xs gap-2">
                    <ShieldCheck className="h-5 w-5" />
                    السيادة مفعلة
                </div>
            </header>

            {/* --- ATOMIC RADAR HUD --- */}
            <section className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-purple-600/20 rounded-[2.5rem] blur opacity-25 group-hover:opacity-50 transition duration-1000" />
                <Card className="bg-zinc-900/80 backdrop-blur-3xl border-primary/20 shadow-2xl rounded-[2.5rem] overflow-hidden relative z-10">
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
                                    className="h-16 bg-black/50 border-primary/30 rounded-2xl text-xl font-mono text-center tracking-[0.2em] focus:ring-primary/50 text-white placeholder:opacity-20"
                                    disabled={isSearching}
                                />
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none opacity-30">
                                    <span className="text-[8px] font-black uppercase tracking-widest text-primary">Sovereign Snipe</span>
                                    <ArrowUpRight className="h-4 w-4 text-primary" />
                                </div>
                            </div>
                            <Button type="submit" disabled={isSearching || !searchQuery} className="h-16 w-full md:w-48 rounded-2xl font-black text-lg gap-2 shadow-xl shadow-primary/10 bg-primary text-black hover:bg-primary/90 transition-all active:scale-95">
                                {isSearching ? <Loader2 className="h-6 w-6 animate-spin" /> : "قنص الهدف"}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </section>

            {/* --- SNIPE RESULT & FORENSIC ARCHIVE --- */}
            {searchResult && (
                <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in zoom-in-95 slide-in-from-top-4 duration-500">
                    {/* The Judicial Card */}
                    <Card className="lg:col-span-1 bg-zinc-900/40 border-2 border-primary/30 rounded-[2.5rem] overflow-hidden shadow-[0_0_30px_rgba(190,174,119,0.15)] flex flex-col">
                        <div className="bg-primary/10 border-b border-primary/20 p-6 flex justify-between items-center">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-primary text-black rounded-xl"><FileText className="h-6 w-6" /></div>
                                <div>
                                    <h2 className="text-lg font-black tracking-tight uppercase">الملف الجنائي</h2>
                                    <p className="text-[8px] font-mono text-primary font-bold">Ref: {searchResult.atomicId}</p>
                                </div>
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => setSearchResult(null)} className="text-primary hover:bg-primary/10"><XCircle className="h-5 w-5" /></Button>
                        </div>
                        <CardContent className="p-6 space-y-6 flex-1">
                            <div className="bg-black/40 p-5 rounded-3xl border border-white/5 space-y-4">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 bg-zinc-800 rounded-full flex items-center justify-center border border-white/10 text-primary">
                                        {searchResult.type === 'users' ? <User className="h-5 w-5" /> : searchResult.type === 'trips' ? <MapPin className="h-5 w-5" /> : <Ticket className="h-5 w-5" />}
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-slate-500 uppercase">الكيان المستهدف</p>
                                        <p className="text-base font-black">{searchResult.firstName || searchResult.passengerName || 'بيانات ميدانية'}</p>
                                    </div>
                                </div>
                                <div className="pt-4 border-t border-white/5 space-y-2 text-xs">
                                    <div className="flex justify-between"><span className="text-slate-500">الحالة:</span><Badge className="bg-blue-600 h-4 text-[8px] font-black uppercase">{searchResult.status || searchResult.role}</Badge></div>
                                    <div className="flex justify-between"><span className="text-slate-500">القطاع:</span><span className="font-bold">{searchResult.operatingCountry || 'دولي'}</span></div>
                                    <div className="flex justify-between"><span className="text-slate-500">التوقيت:</span><span className="font-mono opacity-70">{formatDate(searchResult.createdAt, 'dd/MM/yyyy', locale)}</span></div>
                                </div>
                            </div>
                            
                            <div className="bg-black/20 rounded-3xl border border-white/5 p-5 space-y-4">
                                <p className="text-[10px] text-slate-500 uppercase font-black flex items-center gap-2"><Activity className="h-3 w-3 text-primary" /> النبض التشغيلي</p>
                                {searchResult.type === 'users' ? (
                                    <div className="space-y-3">
                                        <div className="space-y-1"><p className="text-[8px] text-slate-500 uppercase font-black">رقم التواصل</p><p className="text-sm font-mono ltr text-right">{searchResult.phoneNumber || 'N/A'}</p></div>
                                        <div className="space-y-1"><p className="text-[8px] text-slate-500 uppercase font-black">الرصيد / المحفظة</p><p className="text-lg font-black text-emerald-500">{searchResult.walletBalance || 0} JOD</p></div>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <div className="space-y-1"><p className="text-[8px] text-slate-500 uppercase font-black">المسار</p><p className="text-sm font-black">{getCityName(searchResult.origin, locale)} ➝ {getCityName(searchResult.destination, locale)}</p></div>
                                        <div className="space-y-1"><p className="text-[8px] text-slate-500 uppercase font-black">المقاعد / الركاب</p><p className="text-xl font-black">{searchResult.seats || searchResult.availableSeats} مقعد</p></div>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Forensic Tribunal: Chat Archive Decoder */}
                    <Card className="lg:col-span-2 bg-zinc-900/60 border-2 border-primary/20 rounded-[2.5rem] overflow-hidden flex flex-col shadow-2xl relative">
                        <div className="bg-muted/30 border-b border-white/5 p-6 flex items-center gap-3">
                            <div className="p-2 bg-primary/10 rounded-lg text-primary"><Gavel className="h-5 w-5" /></div>
                            <div>
                                <h2 className="text-lg font-black tracking-tight uppercase">الأرشيف الجنائي (المحكمة الرقمية)</h2>
                                <p className="text-[8px] text-muted-foreground font-bold uppercase tracking-widest">Forensic Evidence Timeline [SCR-899]</p>
                            </div>
                        </div>

                        <CardContent className="flex-1 overflow-hidden p-0 flex flex-col relative">
                            {!isArchiveUnlocked ? (
                                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 backdrop-blur-xl p-8 text-center gap-6">
                                    <div className="bg-red-500/10 p-6 rounded-full border border-red-500/20">
                                        <Lock className="h-12 w-12 text-red-500 animate-pulse" />
                                    </div>
                                    <div className="space-y-2">
                                        <h3 className="text-xl font-black text-white">فك أختام الأرشيف</h3>
                                        <p className="text-xs text-muted-foreground font-bold max-w-xs mx-auto">هذا القطاع يحتوي على سجلات المحادثات المؤرشفة. يتطلب الولوج إدخال الرمز السيادي الموحد.</p>
                                    </div>
                                    <form onSubmit={handleUnlockArchive} className="flex flex-col gap-4 w-full max-w-xs">
                                        <Input 
                                            type="password"
                                            inputMode="numeric"
                                            maxLength={4}
                                            placeholder="أدخل رمز PIN السيادي..."
                                            value={pinInput}
                                            onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                                            className="h-14 bg-white/5 border-white/10 text-center text-2xl font-mono tracking-[1em]"
                                        />
                                        <Button type="submit" className="h-14 rounded-2xl font-black text-sm gap-2 bg-primary text-black">
                                            <Unlock className="h-4 w-4" /> فك التشفير الجنائي
                                        </Button>
                                    </form>
                                </div>
                            ) : (
                                <div className="flex-1 overflow-y-auto p-6 space-y-4 no-scrollbar">
                                    {forensicLog.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center py-20 text-center opacity-30 gap-4">
                                            <MessageSquare className="h-16 w-16" />
                                            <p className="text-sm font-black italic uppercase tracking-widest">No Archived Conversations Found for this entity.</p>
                                        </div>
                                    ) : (
                                        <div className="relative border-r border-primary/10 mr-4 space-y-6 pb-10">
                                            {forensicLog.map((log) => (
                                                <div key={log.id} className="relative mr-6 animate-in slide-in-from-right-4 duration-500">
                                                    <div className="absolute -right-[31px] top-1.5 h-4 w-4 rounded-full bg-primary shadow-[0_0_10px_rgba(190,174,119,0.5)] border-2 border-black" />
                                                    <div className="bg-black/40 border border-white/5 p-4 rounded-2xl space-y-2 shadow-inner">
                                                        <div className="flex justify-between items-center border-b border-white/5 pb-2">
                                                            <span className="text-[10px] font-black text-primary uppercase tracking-wider">{log.sender}</span>
                                                            <span className="text-[8px] font-mono text-muted-foreground opacity-50">{log.time}</span>
                                                        </div>
                                                        <p className="text-xs leading-relaxed text-slate-300 font-medium">{log.message}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </CardContent>
                        
                        <div className="p-4 bg-black border-t border-white/5 text-center flex items-center justify-center gap-3 grayscale opacity-30 pointer-events-none">
                            <ShieldCheck className="h-4 w-4" />
                            <span className="text-[7px] font-black uppercase tracking-[0.3em]">Evidence Sealed & Compressed - Forensic Protocol Active</span>
                        </div>
                    </Card>
                </section>
            )}

            {/* --- THE SOVEREIGN GRID --- */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, i) => (
                    <Card key={i} className="bg-zinc-900/50 border-primary/10 shadow-xl rounded-[2rem] hover:border-primary/40 transition-all group overflow-hidden relative">
                        <div className="absolute top-0 left-0 w-1 h-full bg-primary opacity-30 group-hover:opacity-100 transition-opacity" />
                        <CardContent className="p-6 space-y-4">
                            <div className="flex justify-between items-start">
                                <div className="p-3 bg-black rounded-2xl shadow-inner group-hover:scale-110 transition-transform border border-white/5">
                                    <stat.icon className={cn("h-6 w-6", stat.color)} />
                                </div>
                                <Badge variant="outline" className="font-mono text-[10px] border-white/10 text-slate-500">{stat.prefix}</Badge>
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">{stat.label}</p>
                                {isLoading ? (
                                    <Skeleton className="h-10 w-24 bg-zinc-800 mt-2" />
                                ) : (
                                    <h3 className="text-4xl font-black text-white mt-1 tracking-tighter">
                                        {stat.value?.toLocaleString() || 0}
                                    </h3>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* --- SYSTEM PULSE MONITOR --- */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pb-20">
                <Card className="lg:col-span-2 bg-zinc-900/30 border-primary/10 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col">
                    <CardHeader className="bg-zinc-900/50 border-b border-white/5 p-6">
                        <CardTitle className="text-sm font-black flex items-center gap-2 text-primary">
                            <Activity className="h-4 w-4" />
                            مؤشر الحيوية المركزية (System Vitality)
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 p-8 flex items-center justify-center text-center">
                        <div className="space-y-4 opacity-20 grayscale filter">
                            <Database className="h-20 w-20 mx-auto text-primary" />
                            <p className="text-xs font-bold max-w-xs mx-auto text-white leading-relaxed">
                                محرك الرؤية الشاملة يحلل البيانات الميدانية عبر الترقيم الذري. النبض مستقر والحقيقة مجردة.
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-primary/5 border-primary/20 rounded-[2.5rem] shadow-xl p-8 flex flex-col justify-center items-center text-center gap-6 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
                    <div className="bg-primary/10 p-6 rounded-full border border-primary/30">
                        <AlertCircle className="h-12 w-12 text-primary animate-bounce" />
                    </div>
                    <div className="space-y-2">
                        <h4 className="text-lg font-black text-primary uppercase italic tracking-widest">ميثاق المالك</h4>
                        <p className="text-[10px] text-slate-400 leading-relaxed font-bold">
                            أنت ترى الآن "الحقيقة المجردة" للنظام. كل رقم هنا موثق سحابياً بذرية مطلقة. تلاعب الموظفين مستحيل، والخطأ البشري معدوم بفضل العدادات الذرية.
                        </p>
                    </div>
                    <div className="w-full h-px bg-white/5" />
                    <p className="text-[8px] font-mono text-primary/40 uppercase tracking-[0.3em]">Safar Gate - Sovereign Shield Active</p>
                </Card>
            </div>

        </div>
    );
}
