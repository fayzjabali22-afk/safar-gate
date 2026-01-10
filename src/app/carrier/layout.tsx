'use client';

import { useUserProfile } from '@/hooks/use-user-profile';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, useMemo } from 'react';
import { Ship, LayoutDashboard, Search, PlusCircle, Archive, Menu, Route, User, ArrowRightLeft, Loader2, ListChecks, List, CircleUser, AlertTriangle, Settings } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { AddTripDialog } from '@/app/carrier/add-trip-dialog';
import { CarrierBottomNav } from '@/components/carrier/carrier-bottom-nav';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { CarrierMobileMenu } from '@/components/carrier/carrier-mobile-menu';
import { Logo } from '@/components/logo';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { updateDoc, collection, query, where } from 'firebase/firestore';
import { errorEmitter, FirestorePermissionError, useCollection, useFirestore, useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';


function LoadingSpinner() {
    return (
        <div className="flex h-screen w-full items-center justify-center bg-background">
            <div className="flex flex-col items-center gap-4">
                <Ship className="h-16 w-16 animate-pulse text-primary" />
                <p className="font-bold text-lg text-muted-foreground">جاري تحميل واجهة الناقل...</p>
            </div>
        </div>
    );
}

function IncompleteProfileScreen() {
    return (
        <div className="flex h-screen w-full items-center justify-center bg-background p-4" dir="rtl">
            <Alert variant="destructive" className="max-w-md text-center border-2">
                <AlertTriangle className="h-5 w-5" />
                <AlertTitle className="font-bold text-lg">!ملف شخصي غير مكتمل</AlertTitle>
                <AlertDescription>
                   للبدء في استقبال الطلبات ونشر الرحلات، يجب عليك أولاً إكمال بيانات مركبتك الأساسية (نوع المركبة ورقم اللوحة) من صفحة ملفك الشخصي.
                    <Button asChild className="mt-4">
                        <Link href="/carrier/profile">
                            <Settings className="ml-2 h-4 w-4"/>
                            الذهاب إلى الملف الشخصي الآن
                        </Link>
                    </Button>
                </AlertDescription>
            </Alert>
        </div>
    );
}

export default function CarrierLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isAddTripDialogOpen, setIsAddTripDialogOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { user, profile, isLoading, userProfileRef } = useUserProfile();
  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();

  // === DATA QUERIES FOR BADGES ===
  const opportunitiesQuery = useMemo(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'trips'), where('status', '==', 'Awaiting-Offers'), where('requestType', '==', 'General'));
  }, [firestore, user]);

  const bookingRequestsQuery = useMemo(() => {
    if (!firestore || !user) return null;
    return query(
        collection(firestore, 'bookings'),
        where('carrierId', '==', user.uid),
        where('status', '==', 'Pending-Carrier-Confirmation')
    );
  }, [firestore, user]);

  const directTripRequestsQuery = useMemo(() => {
    if (!firestore || !user) return null;
    return query(
        collection(firestore, 'trips'),
        where('requestType', '==', 'Direct'),
        where('targetCarrierId', '==', user.uid),
        where('status', '==', 'Awaiting-Offers')
    );
  }, [firestore, user]);

  const { data: opportunitiesData, isLoading: isLoadingOpportunities } = useCollection(opportunitiesQuery);
  const { data: bookingRequestsData, isLoading: isLoadingBookings } = useCollection(bookingRequestsQuery);
  const { data: directTripRequestsData, isLoading: isLoadingDirectTrips } = useCollection(directTripRequestsQuery);

  const isBadgeLoading = isLoadingOpportunities || isLoadingBookings || isLoadingDirectTrips;

  const bookingRequestsCount = (bookingRequestsData?.length || 0) + (directTripRequestsData?.length || 0);
  const opportunitiesCount = opportunitiesData?.length || 0;
  
  const sidebarNavLinks = useMemo(() => [
    { href: '/carrier', label: 'لوحة القيادة', icon: LayoutDashboard, exact: true, count: 0 },
    { href: '/carrier/opportunities', label: 'سوق الطلبات', icon: Search, exact: false, count: opportunitiesCount },
    { href: '/carrier/bookings', label: 'صندوق الطلبات', icon: List, exact: false, count: bookingRequestsCount },
    { href: '/carrier/trips', label: 'رحلاتي المجدولة', icon: Route, exact: false, count: 0 },
    { href: '/carrier/archive', label: 'الأرشيف', icon: Archive, exact: false, count: 0 },
    { href: '/carrier/conditions', label: 'الشروط الدائمة', icon: ListChecks, exact: false, count: 0 },
  ], [opportunitiesCount, bookingRequestsCount]);


  // === CARRIER GUARD PROTOCOL (Order 16-B) ===
  const isProfileComplete = useMemo(() => {
    if (!profile) return false;
    // Essential fields for a carrier to be operational.
    return !!(profile.vehicleType && profile.vehiclePlateNumber);
  }, [profile]);
  
  useEffect(() => {
    if (!isLoading) {
      // 1. Role Check: Ensure user is a carrier.
      if (profile && profile.role !== 'carrier') {
        router.replace('/dashboard');
        return;
      }
      
      // 2. Profile Completion Check (Order 16-B)
      // If profile is not complete, and we are NOT on the profile page, force redirect.
      if (!isProfileComplete && pathname !== '/carrier/profile') {
        router.replace('/carrier/profile');
      }
    }
  }, [isLoading, profile, isProfileComplete, pathname, router]);

  if (isLoading || !profile) {
    return <LoadingSpinner />;
  }

  // If profile is incomplete and we're not on the profile page, show a locked screen.
  if (!isProfileComplete && pathname !== '/carrier/profile') {
    return <IncompleteProfileScreen />;
  }
  // ===============================

  const handleSignOut = async () => {
    if (!auth) {
      toast({
        variant: "destructive",
        title: 'خطأ',
        description: 'خدمة المصادقة غير متاحة.',
      });
      return;
    }
    try {
      await signOut(auth);
      toast({
        title: 'تم تسجيل الخروج بنجاح',
      });
      router.push('/carrier-login');
    } catch (error) {
      toast({
        variant: "destructive",
        title: 'فشل تسجيل الخروج',
        description: 'حدث خطأ ما. يرجى المحاولة مرة أخرى.',
      });
    }
  };

  const isDevUser = user?.email === 'dev@safar.com';

  return (
    <TooltipProvider>
      <div className="flex min-h-screen w-full flex-col bg-background" dir="rtl">
        
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-card px-4 md:px-6">
            <div className="flex items-center gap-2">
                <div className="md:hidden">
                    <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                      <SheetTrigger asChild>
                        <Button variant="outline" size="icon">
                            <Menu className="h-5 w-5" />
                        </Button>
                      </SheetTrigger>
                      <SheetContent side="right" className="p-0">
                         <CarrierMobileMenu onLinkClick={() => setIsMobileMenuOpen(false)} navLinks={sidebarNavLinks} />
                      </SheetContent>
                    </Sheet>
                </div>
                <Link href="/carrier" className="hidden md:flex">
                  <Logo />
                </Link>
            </div>
            
            <div className="md:hidden">
              <Logo />
            </div>

            <div className='flex items-center gap-4'>
                {isDevUser && (
                    <Button variant="outline" size="icon" onClick={() => router.push('/dashboard')}>
                        <ArrowRightLeft className="h-4 w-4"/>
                    </Button>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="secondary" size="icon" className="rounded-full">
                      <CircleUser className="h-5 w-5" />
                      <span className="sr-only">Toggle user menu</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>مرحباً، {profile?.firstName || 'أيها الناقل'}</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => router.push('/carrier/profile')}>الإعدادات</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleSignOut}>تسجيل الخروج</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>

        <div className="grid h-full flex-1 grid-cols-1 md:grid-cols-[240px_1fr]">
            <aside className="hidden h-full border-l bg-card p-4 overflow-y-auto md:block space-y-4">
                
                <Button
                    id="new-trip-button"
                    size="lg"
                    className="w-full bg-turquoise text-black font-bold hover:bg-turquoise/80"
                    onClick={() => setIsAddTripDialogOpen(true)}
                >
                    <PlusCircle className="ml-2 h-5 w-5" />
                    تأسيس رحلة جديدة
                </Button>
                
                <nav className="flex flex-col gap-1">
                    {sidebarNavLinks.map(link => {
                        const isActive = link.exact ? pathname === link.href : pathname.startsWith(link.href);
                        return (
                            <Link key={link.href} href={link.href}>
                                <div className={cn(
                                    "flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-foreground transition-all hover:bg-accent hover:text-accent-foreground",
                                    isActive && "bg-primary text-primary-foreground font-bold"
                                )}>
                                    <div className="flex items-center gap-3">
                                      <link.icon className="h-4 w-4" />
                                      {link.label}
                                    </div>
                                    {(isBadgeLoading || link.count > 0) && (
                                        <Badge variant="destructive" className="bg-orange-500 text-white flex items-center justify-center w-6 h-6">
                                            {isBadgeLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : link.count}
                                        </Badge>
                                    )}
                                </div>
                            </Link>
                        )
                    })}
                </nav>
            </aside>

            <main className="flex-1 overflow-y-auto bg-background/80 pb-24 md:pb-0 p-4">
                {children}
            </main>
        </div>
        
        <CarrierBottomNav onAddTripClick={() => setIsAddTripDialogOpen(true)} navLinks={sidebarNavLinks.filter(l => l.href !== '/carrier/conditions')} />
      </div>
      
      <AddTripDialog 
        isOpen={isAddTripDialogOpen}
        onOpenChange={setIsAddTripDialogOpen}
      />
    </TooltipProvider>
  );
}
