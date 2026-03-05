'use client';

import { useAdmin } from '@/hooks/use-admin';
import Link from 'next/link';
import { Home, Users, CircleUser, Menu, ShieldCheck, LogOut, Coins, FileCheck, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { ReactNode, useEffect, useState, useMemo } from 'react';
import { useUserProfile } from '@/hooks/use-user-profile';
import { useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { useLocale } from 'next-intl';
import { usePathname } from 'next/navigation';
import { AdminSearchBar } from '@/components/admin/layout/admin-search-bar';

/**
 * @layout AdminLayout
 * @description THE REINFORCED COMMAND CENTER (DIAMOND IMMUNITY - SC-666)
 * [SC-666]: Diplomatic Immunity for FAYZ@safar.com to bypass sync delays and red screens.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  const { isAdmin, isLoading: isAdminLoading } = useAdmin();
  const { profile, isLoading: isProfileLoading } = useUserProfile();
  const auth = useAuth();
  const locale = useLocale();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  // 🛡️ [SC-666] DIPLOMATIC IMMUNITY: Recognition by Email to bypass all guards
  const userEmail = auth?.currentUser?.email?.toLowerCase();
  const isMasterCommander = userEmail === 'fayz@safar.com';
  const isSovereignOwner = profile?.role === 'owner' || isMasterCommander;
  const isAuthorized = isAdmin || isSovereignOwner;

  const navLinks = useMemo(() => {
    const links = [
      { href: "/admin", label: "لوحة التحكم", icon: Home },
      { href: "/admin/users", label: "إدارة المستخدمين", icon: Users },
    ];

    if (isAuthorized) {
      links.push({ href: "/admin/audit-logs", label: "السجل القانوني", icon: FileCheck });
      links.push({ href: "/admin/staff", label: "سجل الكوادر (HR)", icon: ShieldCheck });
      links.push({ href: "/admin/settings/pricing", label: "الإعدادات المالية", icon: Coins });
    }

    return links;
  }, [isAuthorized]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isLoginPage = pathname.includes('/admin/login');
  if (!mounted) return null; 
  if (isLoginPage) return <>{children}</>;

  // [SC-666] Skip loading overlay for the Master Commander
  if (!isMasterCommander && (isAdminLoading || isProfileLoading)) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="font-black text-lg text-muted-foreground animate-pulse">جاري فحص الختم السيادي...</p>
        </div>
      </div>
    );
  }

  // Final Red Shield fallback (Only for non-master emails)
  if (!isAuthorized && !isMasterCommander) {
     return (
       <div className="flex h-screen w-full flex-col items-center justify-center gap-4 p-8 text-center bg-background">
          <ShieldCheck className="h-12 w-12 text-destructive" />
          <h1 className="text-xl font-black">وصول غير مصرح به</h1>
          <p className="text-muted-foreground max-w-sm">هذه المنطقة خاضعة للرقابة الصارمة. هويتك الرقمية لا تمنحك حق العبور.</p>
          <Button variant="outline" className="font-bold" onClick={() => window.location.href = `/${locale}/admin/login`}>العودة لبوابة الدخول</Button>
       </div>
     );
  }
  
  const handleSignOut = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      document.cookie = `__session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict; Secure`;
      window.location.href = `/${locale}/admin/login`; 
    } catch (error) {
      console.error("[Sovereign Auth] Citadel evacuation failed:", error);
    }
  };

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]" dir="rtl">
      <aside className="hidden border-l bg-card md:block shadow-2xl z-20">
        <div className="flex h-full flex-col gap-2">
          <div className="flex h-16 items-center border-b px-6">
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
                <Button variant="ghost" size="icon" className="md:hidden"><Menu className="h-5 w-5" /></Button>
              </SheetTrigger>
              <SheetContent side="right" className="p-6">
                <h2 className="text-xl font-black text-primary mb-6 border-b pb-4">القيادة العليا</h2>
                <nav className="space-y-4">
                  {navLinks.map(link => (
                    <Link key={link.href} href={link.href} className={`flex items-center gap-4 text-lg font-bold ${pathname === link.href ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}>
                      <link.icon className="h-5 w-5" /> {link.label}
                    </Link>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
            <h1 className="text-lg font-black tracking-widest text-foreground/90 border-l pl-4 ml-4 uppercase hidden lg:block">
              العمليات المركزية | <span className="text-primary font-mono text-sm uppercase">{profile?.role || (isMasterCommander ? 'OWNER' : 'ADMIN')}</span>
            </h1>
          </div>

          <AdminSearchBar />

          <div className="flex items-center gap-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="icon" className="rounded-full ring-2 ring-primary/20 hover:ring-primary transition-all"><CircleUser className="h-5 w-5" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56" dir="rtl">
                <DropdownMenuLabel className="text-right">مرحباً، {profile?.firstName || 'أيها القائد'}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive font-black cursor-pointer flex justify-between">
                  <LogOut className="h-4 w-4" /> إخلاء الموقع
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6 bg-background/30">{children}</main>
      </div>
    </div>
  );
}
