"use client";

import { useState, useMemo, useEffect } from "react";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { useUser, useAuth, useFirestore, useCollection } from "@/firebase";
import { signOut } from "firebase/auth";
import { useTranslations, useLocale } from "next-intl";
import {
  LayoutDashboard,
  Map,
  List,
  MessageSquare,
  LogOut,
  Menu,
  Archive,
  ListChecks,
  Facebook,
  Instagram,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { collection, query, where, doc, onSnapshot } from "firebase/firestore";
import { CarrierMobileMenu } from "@/components/carrier/carrier-mobile-menu";
import { CarrierBottomNav } from "@/components/carrier/carrier-bottom-nav";
import { NotificationBell } from "@/components/notification-bell";
import { AddTripDialog } from "@/components/carrier/add-trip-dialog";
import { useToast } from "@/hooks/use-toast";
import { useUnreadChats } from "@/hooks/use-unread-chats";
import Image from "next/image";
import { LanguageSwitcher } from "@/components/language-switcher";

/**
 * @file src/app/[locale]/carrier/layout.tsx
 * @description THE STERILIZED CARRIER SHELL (SC-544-SYNC)
 * Finalized logout logic to purge PWA ghost caches and cookies.
 */
export default function CarrierLayout({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const firestore = useFirestore();
  const { toast } = useToast();
  const t = useTranslations("carrierLayout");
  const locale = useLocale();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAddTripOpen, setIsAddTripOpen] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [isSocialOpen, setIsSocialOpen] = useState(false);

  useEffect(() => {
    if (user?.uid && firestore) {
      const unsub = onSnapshot(doc(firestore, "users", user.uid), (snap) => {
        if (snap.exists()) setProfile(snap.data());
      });
      return () => unsub();
    }
  }, [user, firestore]);

  const unreadChatsCount = useUnreadChats();

  const activeTripsQuery = useMemo(() => {
    if (!user?.uid || !firestore) return null;
    return query(collection(firestore, "trips"), where("carrierId", "==", user.uid), where("status", "in", ["Planned", "In-Transit"]));
  }, [user, firestore]);
  const { data: activeTrips } = useCollection(activeTripsQuery);
  const hasActiveTrip = !!(activeTrips && activeTrips.length > 0);

  const handleAddTripClick = () => {
    if (hasActiveTrip) {
      toast({ variant: "destructive", title: t("activeTrip"), description: t("activeTripDesc") });
    } else {
      setIsAddTripOpen(true);
    }
  };

  const handleLogout = async () => {
    try {
      if (auth) await signOut(auth);
      
      // [SC-544-SYNC] Sovereign Cache Purge
      // 1. Manually expire the session cookie as a fallback
      document.cookie = `__session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict; Secure`;

      // 2. Protocol 13: Unregister Service Workers to clear ghost caches from the PWA shell
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const registration of registrations) {
          await registration.unregister();
        }
      }
      
      // 3. Force a hard reload to clear all states and redirect to login via Middleware
      window.location.href = `/${locale}/login`; 
    } catch (error) {
      // Protocol 20: No silent errors
      console.error("[Sovereign Auth] Logout execution failed:", error);
    }
  };

  const navLinks = [
    { href: "/carrier", label: t("command"), icon: LayoutDashboard, exact: true, count: 0, mobile: true },
    { href: "/carrier/opportunities", label: t("market"), icon: Map, exact: false, count: 0, mobile: true },
    { href: "/carrier/bookings", label: t("requests"), icon: List, exact: false, count: 0, mobile: true },
    { href: "/chats", label: t("messages"), icon: MessageSquare, exact: false, count: unreadChatsCount, mobile: true },
    { href: "/carrier/trips", label: t("myTrips"), icon: List, exact: false, count: 0 },
    { href: "/carrier/archive", label: t("archive"), icon: Archive, exact: true, count: 0 },
    { href: "/carrier/conditions", label: t("ProfessionalConditions"), icon: ListChecks, exact: true, count: 0 },
    { href: "/carrier/Permanent", label: t("permanentConditions"), icon: ListChecks, exact: true, count: 0 },
  ];

  if (isUserLoading) return null;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between px-4">
          <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side={locale === "ar" ? "right" : "left"} className="p-0">
              <CarrierMobileMenu onLinkClick={() => setIsSidebarOpen(false)} navLinks={navLinks} />
            </SheetContent>
          </Sheet>

          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setIsSocialOpen(true)}>
            <Image src="/logo.png" alt="Safar Gate" width={150} height={40} priority className="w-[110px] md:w-[150px] h-auto mt-5" />
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navLinks.filter(l => !l.mobile).map(link => (
              <Link key={link.href} href={link.href} className={pathname === link.href ? "text-primary" : "text-muted-foreground"}>
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <NotificationBell />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                  <Avatar className="h-9 w-9 border-2 border-primary/10">
                    <AvatarImage src={user?.photoURL || ""} />
                    <AvatarFallback>{profile?.firstName?.[0] || "C"}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{profile?.firstName} {profile?.lastName}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild><Link href="/carrier/profile">{t("carrierProfile")}</Link></DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout} className="text-destructive">{t("logout")}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className="flex-1 container py-6 px-4 mb-20">{children}</main>

      <CarrierBottomNav onAddTripClick={handleAddTripClick} navLinks={navLinks} hasActiveTrip={hasActiveTrip} />
      <AddTripDialog isOpen={isAddTripOpen} onOpenChange={setIsAddTripOpen} />

      <Sheet open={isSocialOpen} onOpenChange={setIsSocialOpen}>
        <SheetContent side="top" className="max-w-sm mx-auto mt-12 rounded-2xl">
          <h3 className="text-lg font-semibold mb-4 text-center">{t("followSocial")}</h3>
          <div className="flex flex-col gap-4">
            <a href="#" className="flex items-center gap-3 p-2 rounded-lg hover:bg-black hover:text-white transition-colors"><Facebook /><span className="font-medium">Facebook</span></a>
            <a href="#" className="flex items-center gap-3 p-2 rounded-lg hover:bg-black hover:text-white transition-colors"><Instagram /><span className="font-medium">Instagram</span></a>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
