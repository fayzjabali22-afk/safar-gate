
'use client';

import { useAdmin } from '@/hooks/use-admin';
import Link from 'next/link';
import { 
  Home, Users, CircleUser, Menu, ShieldCheck, LogOut, 
  Coins, FileCheck, Loader2, Briefcase, Banknote, 
  Shield, Zap, MessageSquare, Globe, Fingerprint, Code 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { ReactNode, useEffect, useState, useMemo, useCallback } from 'react';
import { useUserProfile } from '@/hooks/use-user-profile';
import { useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { useLocale } from 'next-intl';
import { usePathname } from 'next/navigation';
import { AdminSearchBar } from '@/components/admin/layout/admin-search-bar';

/**
 * @layout AdminLayout
 * @description THE REINFORCED SOVEREIGN SHELL (DIAMOND STERILIZED - SC-709)
 * [SC-709]: RESTORED FINANCE. Expanded navigation for the Owner. Full transparency mode.
 * Protocol 16: Sterilized. Unified access logic.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  const { isAdmin, isLoading: isAdminLoading } = useAdmin();
  const { profile, checkPermission, isLoading: isProfileLoading } = useUserProfile();
  const auth = useAuth();
  const locale = useLocale();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isSovereignCommander = useMemo(() => {
    return auth?.currentUser?.email?.toLowerCase() === 'fayz@safar.com';
  }, [auth?.currentUser?.email]);

  const isOwner = useMemo(() => {
    return isSovereignCommander || profile?.role === 'owner';
  }, [isSovereignCommander, profile?.role]);

  const navLinks = useMemo(() => {
    // 1. BASE OPS (Visible to all authorized personnel)
    const links = [
      { href: "/admin", label: "لوحة التحكم", icon: Home },
      { href: "/admin/users", label: "إدارة الجمهور", icon: Users },
    ];
    
    // 2. SOVEREIGN EXPANSION: The Owner's Eye & Granular Staff Access
    if (isOwner || checkPermission('fieldControl')) {
      links.push({ href: "/admin/field", label: "إدارة الميدان", icon: Shield });
    }

    if (isOwner || checkPermission('liveMonitoring')) {
      links.push({ href: "/admin/monitoring", label: "محرك النبض", icon: Zap });
    }

    if (isOwner || checkPermission('sovereignComm')) {
      links.push({ href: "/admin/communication", label: "التواصل السيادي", icon: MessageSquare });
    }

    if (isOwner || checkPermission('socialMedia')) {
      links.push({ href: "/admin/media", label: "الإعلام الرقمي", icon: Globe });
    }

    // [SC-709] FINANCE RESTORED: Vital for the Owner and Finance Officers
    if (isOwner || checkPermission('financeAnalytics') || checkPermission('financeVault')) {
      links.push({ href: "/admin/finance/ledger", label: "الخزينة والديوان", icon: Banknote });
    }
    
    if (isOwner || checkPermission('securityAdmin')) {
      links.push({ href: "/admin/staff", label: "سجل الكوادر", icon: Briefcase });
      links.push({ href: "/admin/identity", label: "إدارة الهوية", icon: Fingerprint });
    }

    if (isOwner || checkPermission('financeVault')) {
      links.push({ href: "/admin/settings/pricing", label: "غرفة التسعير", icon: Coins });
    }

    if (isOwner || profile?.role === 'developer') {
      links.push({ href: "/admin/dev", label: "شاشة البرمجة", icon: Code });
    }

    if (isOwner || isAdmin) {
      links.push({ href: "/admin/audit-logs", label: "السجل القانوني", icon: FileCheck });
    }

    return links;
  }, [isOwner, checkPermission, profile?.role, isAdmin]);

  const handleSignOut = useCallback(async () => {
    if (!auth) return;
    await signOut(auth);
    document.cookie = `__session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict; Secure`;
    window.location.href = `/${locale}/admin/login`; 
  }, [auth, locale]);

  const isLoginPage = pathname.includes('/admin/login');

  if (!mounted) return null; 
  if (isLoginPage) return <>{children}</>;

  if (!isSovereignCommander && (isAdminLoading || isProfileLoading)) {
    return <div className="flex h-screen w-full items-center justify-center bg-background"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>;
  }

  // Border Guard: Absolute denial for non-admin profiles
  const isAnyAdminRole = isOwner || isAdmin;
  if (!isAnyAdminRole) {
     return (
       <div className="flex h-screen w-full flex-col items-center justify-center gap-4 p-8 text-center bg-background">
          <ShieldCheck className="h-12 w-12 text-destructive" />
          <h1 className="text-xl font-black">وصول غير مصرح به</h1>
          <Button variant="outline" className="font-bold" onClick={() => window.location.href = `/${locale}/admin/login`}>العودة للبوابة</Button>
       </div>
     );
  }

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]" dir="rtl">
      <aside className="hidden border-l bg-card md:block shadow-2xl z-20 overflow-y-auto border-primary/10">
        <div className="flex h-full flex-col gap-2">
          <div className="flex h-16 items-center border-b px-6 shrink-0">
            <h1 className="text-lg font-black tracking-widest text-primary uppercase">قيادة سفريات</h1>
          </div>
          <nav className="flex-1 px-2 py-4 space-y-1">
            {navLinks.map(link => (
              <Link key={link.href} href={link.href} className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-all font-bold text-sm ${pathname === link.href ? "bg-primary/10 text-primary shadow-inner" : "text-muted-foreground hover:text-primary hover:bg-muted/50"}`}>
                <link.icon className="h-4 w-4" /> {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </aside>
      <div className="flex flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b bg-card/50 backdrop-blur-md px-6 sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="p-0 border-0">
                <nav className="flex flex-col gap-2 p-4 h-full overflow-y-auto">
                  {navLinks.map(link => (
                    <Link key={link.href} href={link.href} className={`flex items-center gap-4 rounded-lg px-4 py-3 text-lg font-bold transition-all ${pathname === link.href ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted"}`}>
                      <link.icon className="h-5 w-5" /> {link.label}
                    </Link>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
            <h1 className="text-lg font-black tracking-widest text-foreground/90 uppercase hidden lg:block">العمليات المركزية | <span className="text-primary font-mono text-sm uppercase">{isSovereignCommander ? 'MASTER' : (profile?.role || 'ADMIN')}</span></h1>
          </div>
          <AdminSearchBar />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="icon" className="rounded-full">
                <CircleUser className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56" dir="rtl">
              <DropdownMenuLabel className="text-right">مرحباً، {profile?.firstName || 'أيها القائد'}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut} className="text-destructive font-black cursor-pointer flex justify-between">
                <LogOut className="h-4 w-4" /> إخلاء الموقع
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="flex-1 p-4 md:p-6 bg-background/30 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
