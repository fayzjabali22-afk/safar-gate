'use client';

import { useAdmin } from '@/hooks/use-admin';
import Link from 'next/link';
import {
  Home,
  Users,
  CircleUser,
  Menu,
  ShieldCheck,
  LogOut,
  Coins,
  FileCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { useUserProfile } from '@/hooks/use-user-profile';
import { useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { useLocale } from 'next-intl';
import { usePathname } from 'next/navigation';

function AdminLoadingScreen() {
    return (
        <div className="flex h-screen w-full items-center justify-center bg-background">
            <div className="flex flex-col items-center gap-4">
                <ShieldCheck className="h-16 w-16 animate-pulse text-primary" />
                <p className="font-bold text-lg text-muted-foreground">جاري التحقق من صلاحيات المدير...</p>
            </div>
        </div>
    );
}

/**
 * @layout AdminLayout
 * @description THE REINFORCED CITADEL (BYPASS FIXED - SC-554)
 * Exempts the login page from access checks to prevent the "Unauthorized" loop.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  const { isAdmin, isLoading: isAdminLoading } = useAdmin();
  const { profile, user, isLoading: isProfileLoading } = useUserProfile();
  const auth = useAuth();
  const { toast } = useToast();
  const locale = useLocale();
  const pathname = usePathname();

  // [SC-547] Hydration Shield
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // [SC-554] EXEMPTION: Do not guard the login page itself
  const isLoginPage = pathname.includes('/admin/login');

  if (!mounted) return null;

  // If it's the login page, render children directly without further checks
  if (isLoginPage) {
    return <>{children}</>;
  }

  // Show loading while checking Firestore profile for non-login pages
  if (isAdminLoading || isProfileLoading) {
    return <AdminLoadingScreen />;
  }

  // [SC-554-FIX] Enhanced Guard: Identify by Email (Sovereign Passport) OR Role
  const isSovereignOwner = user?.email === 'owner@safar.com';
  const hasAccess = isAdmin || isSovereignOwner;

  if (!hasAccess) {
     return (
       <div className="flex h-screen w-full flex-col items-center justify-center gap-4 p-8 text-center bg-background">
          <div className="p-4 bg-destructive/10 rounded-full">
            <ShieldCheck className="h-12 w-12 text-destructive" />
          </div>
          <h1 className="text-xl font-bold">وصول غير مصرح به</h1>
          <p className="text-muted-foreground max-w-sm">سيقوم حرس الحدود بنقلك إلى بوابة الدخول فوراً.</p>
          <Button variant="outline" onClick={() => window.location.href = `/${locale}/admin/login`}>
            العودة للدخول
          </Button>
       </div>
     );
  }
  
  const handleSignOut = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      document.cookie = `__session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict; Secure`;
      toast({ title: 'تم تسجيل الخروج بنجاح' });
      window.location.href = `/${locale}/admin/login`; 
    } catch (error) {
      console.error("[Sovereign Admin] Logout failure:", error);
    }
  };

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]" dir="rtl">
      <aside className="hidden border-l bg-card md:block">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-16 items-center border-b px-4 lg:px-6">
            <div className="flex items-center gap-2 font-semibold">
               <h1 className="text-lg font-black tracking-widest text-primary">CITADEL</h1>
            </div>
          </div>
          <div className="flex-1">
            <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
              <Link
                href="/admin"
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary"
              >
                <Home className="h-4 w-4" />
                لوحة التحكم
              </Link>
              <Link
                href="/admin/users"
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary"
              >
                <Users className="h-4 w-4" />
                إدارة المستخدمين
              </Link>
              <Link
                href="/admin/audit-logs"
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary"
              >
                <FileCheck className="h-4 w-4" />
                السجل القانوني
              </Link>
              <Link
                href="/admin/settings/pricing"
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary"
              >
                <Coins className="h-4 w-4" />
                الإعدادات المالية
              </Link>
            </nav>
          </div>
        </div>
      </aside>
      <div className="flex flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b bg-card px-4 lg:px-6">
          <div className='flex items-center gap-4'>
            <div className="md:hidden">
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="icon" className="shrink-0">
                      <Menu className="h-5 w-5" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="right" className="flex flex-col">
                    <nav className="grid gap-2 text-lg font-medium">
                      <div className="text-xl font-black text-primary mb-4 border-b pb-4 uppercase tracking-widest">
                        القيادة العليا
                      </div>
                      <Link href="/admin" className="mx-[-0.65rem] flex items-center gap-4 rounded-xl px-3 py-2 text-muted-foreground hover:text-foreground">
                        <Home className="h-5 w-5" /> لوحة التحكم
                      </Link>
                      <Link href="/admin/users" className="mx-[-0.65rem] flex items-center gap-4 rounded-xl px-3 py-2 text-muted-foreground hover:text-foreground">
                        <Users className="h-5 w-5" /> إدارة المستخدمين
                      </Link>
                      <Link href="/admin/audit-logs" className="mx-[-0.65rem] flex items-center gap-4 rounded-xl px-3 py-2 text-muted-foreground hover:text-foreground">
                        <FileCheck className="h-5 w-5" /> السجل القانوني
                      </Link>
                      <Link href="/admin/settings/pricing" className="mx-[-0.65rem] flex items-center gap-4 rounded-xl px-3 py-2 text-muted-foreground hover:text-foreground">
                        <Coins className="h-5 w-5" /> الإعدادات المالية
                      </Link>
                    </nav>
                  </SheetContent>
                </Sheet>
            </div>
            <div className="hidden md:flex items-center">
              <h1 className="text-lg font-black tracking-tight text-foreground/80 border-l pl-4 ml-4">
                غرفة العمليات <span className="text-primary font-mono ml-1">ADMIN</span>
              </h1>
            </div>
          </div>
          <div className='flex items-center gap-4'>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="icon" className="rounded-full ring-2 ring-primary/20">
                  <CircleUser className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>مرحباً، {profile?.firstName || 'أيها المشرف'}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                   <LogOut className="ml-2 h-4 w-4" />
                   إخلاء الموقع (تسجيل الخروج)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-background">
          {children}
        </main>
      </div>
    </div>
  );
}
