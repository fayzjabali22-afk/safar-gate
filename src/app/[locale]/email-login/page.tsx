'use client';

import { useState } from 'react';
import { useRouter } from '@/i18n/routing';
import { useLocale, useTranslations } from 'next-intl';
import { useAuth, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { Logo } from '@/components/logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff, Loader2, Mail, Lock, ArrowRight, ArrowLeft, ShieldCheck, User, Car, Briefcase } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { SignJWT } from 'jose';
import { triggerHaptic } from '@/lib/utils';

/**
 * @page EmailLoginPage
 * @description THE REINFORCED STAFF PORTAL (V3.0 - SCR-082)
 * [SCR-082]: Nuclear role detection and secure staff redirection.
 */
export default function EmailLoginPage() {
    const locale = useLocale();
    const t = useTranslations();
    const router = useRouter();
    const auth = useAuth();
    const firestore = useFirestore();
    const { toast } = useToast();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [selectedRole, setSelectedRole] = useState<'traveler' | 'carrier' | 'agent' | 'admin'>('agent');

    const isRTL = locale === 'ar';
    const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

    const getRoleIcon = (role: string) => {
        switch (role) {
            case 'carrier': return <Car className="w-5 h-5" />;
            case 'agent': return <Briefcase className="w-5 h-5" />;
            case 'admin': return <ShieldCheck className="w-5 h-5" />;
            default: return <User className="w-5 h-5" />;
        }
    };

    const getRoleLabel = (role: string) => {
        const labels: Record<string, Record<string, string>> = {
            ar: { traveler: 'مسافر', carrier: 'ناقل', agent: 'وكيل', admin: 'إدارة', owner: 'مالك' },
            en: { traveler: 'Traveler', carrier: 'Carrier', agent: 'Agent', admin: 'Admin', owner: 'Owner' },
        };
        return labels[locale]?.[role] || role;
    };

    const getRedirectPath = (role: string) => {
        const r = role.toLowerCase();
        if (r === 'carrier') return '/carrier';
        if (r === 'agent') return '/agent';
        if (['admin', 'owner', 'developer', 'operations_manager'].includes(r)) return '/admin';
        return '/dashboard';
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!auth || !firestore) return;

        setLoading(true);
        triggerHaptic('light');

        try {
            const credential = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
            const user = credential.user;

            // [SOVEREIGN SENSOR]: Atomic role verification from Firestore
            const userRef = doc(firestore, 'users', user.uid);
            const userSnap = await getDoc(userRef);
            
            if (!userSnap.exists()) {
                throw new Error('USER_NOT_FOUND');
            }

            const userData = userSnap.data();
            const role = userData.role || 'traveler';

            if (userData.isDeactivated) {
                toast({ variant: 'destructive', title: isRTL ? 'الحساب موقوف' : 'Account suspended' });
                setLoading(false);
                return;
            }

            // [PROTOCOL 30]: Force token refresh to capture official claims
            await user.getIdToken(true);

            // [PROTOCOL 30]: Syncing session cookie for Middleware
            const secret = new TextEncoder().encode(process.env.NEXT_PUBLIC_JWT_SECRET || 'safar-gate-secret-2026');
            const sessionToken = await new SignJWT({
                uid: user.uid,
                email: user.email || '',
                role,
                isDeactivated: false,
            })
                .setProtectedHeader({ alg: 'HS256' })
                .setExpirationTime('5d')
                .sign(secret);

            document.cookie = `__session=${sessionToken}; path=/; max-age=432000; SameSite=Strict; Secure`;

            triggerHaptic('success');
            toast({
                title: isRTL ? `أهلاً بك أيها القائد! 👋` : `Welcome Commander! 👋`,
                description: isRTL ? `تم تسجيل الدخول كـ ${getRoleLabel(role)}` : `Logged in as ${getRoleLabel(role)}`,
            });

            // NUCLEAR REDIRECT: Bypass Router for total state sync
            setTimeout(() => {
                window.location.href = `/${locale}${getRedirectPath(role)}`;
            }, 800);

        } catch (err: any) {
            console.error(err);
            toast({ variant: 'destructive', title: isRTL ? 'فشل التحقق من المفاتيح' : 'Authentication Failed' });
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-background overflow-hidden relative" dir={isRTL ? 'rtl' : 'ltr'}>
            <div className="absolute inset-0 bg-primary/5 blur-[120px] rounded-full -z-10" />
            
            <div className="w-full max-w-md space-y-6">
                <div className="flex flex-col items-center text-center gap-4">
                    <Logo />
                    <div>
                        <h1 className="text-3xl font-black tracking-tighter text-foreground italic uppercase">بوابة الكوادر والسيادة</h1>
                        <p className="text-xs text-muted-foreground font-bold uppercase tracking-widest mt-1 opacity-60">Sovereign Staff Node v3.0</p>
                    </div>
                </div>

                <div className="bg-card/80 backdrop-blur-xl border-2 border-primary/20 rounded-[2.5rem] shadow-2xl p-8 space-y-6 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                    
                    <div className="flex gap-2 justify-center flex-wrap">
                        {['agent', 'admin', 'carrier'].map(r => (
                            <button
                                type="button"
                                key={r}
                                onClick={() => { triggerHaptic('light'); setSelectedRole(r as any); }}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black border transition-all ${selectedRole === r
                                    ? 'bg-primary text-black border-primary scale-105 shadow-lg'
                                    : 'bg-muted/50 text-muted-foreground border-transparent hover:bg-muted'
                                    }`}
                            >
                                {getRoleIcon(r)}
                                {getRoleLabel(r)}
                            </button>
                        ))}
                    </div>

                    <form onSubmit={handleLogin} className="space-y-5">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase tracking-widest text-primary/70 mr-1">البريد السيادي المعتمد</Label>
                            <Input
                                type="email"
                                dir="ltr"
                                placeholder="name@safar-gate.com"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                disabled={loading}
                                className="h-12 bg-muted/20 border-primary/10 font-mono text-xs"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase tracking-widest text-primary/70 mr-1">مفتاح الدخول (PIN)</Label>
                            <div className="relative">
                                <Input
                                    type={showPassword ? 'text' : 'password'}
                                    dir="ltr"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    disabled={loading}
                                    className="h-12 bg-muted/20 border-primary/10 font-mono pr-12 text-center text-lg tracking-widest"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(p => !p)}
                                    className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-primary transition-colors"
                                >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>

                        <Button
                            type="submit"
                            className="w-full h-14 text-xl font-black gap-3 shadow-xl hover:scale-[1.02] active:scale-95 transition-all"
                            disabled={loading || !email || password.length < 4}
                        >
                            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <><ShieldCheck className="w-6 h-6" /> عبور آمن</>}
                        </Button>
                    </form>

                    <div className="pt-4 border-t border-white/5">
                        <Button
                            variant="ghost"
                            className="w-full gap-2 text-muted-foreground font-bold text-xs"
                            onClick={() => { triggerHaptic('light'); router.push('/'); }}
                            disabled={loading}
                        >
                            <ArrowIcon className="w-4 h-4" />
                            {isRTL ? 'العودة للساحة العامة' : 'Back to Home'}
                        </Button>
                    </div>
                </div>
                
                <p className="text-center text-[8px] text-muted-foreground font-black uppercase tracking-[0.4em] opacity-30">
                    Sovereign Identity Protocol • Sealed & Protected
                </p>
            </div>
        </div>
    );
}
