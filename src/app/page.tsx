
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/firebase'; 
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, MapPin, CarTaxiFront, User, ArrowLeft } from 'lucide-react';
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function LandingPage() {
  const router = useRouter();
  const auth = useAuth();
  const [isLoading, setIsLoading] = useState(true); 
  const bgImage = PlaceHolderImages.find((img) => img.id === 'login-background');

  // 1. Auto-Redirect Check (Optimization)
  useEffect(() => {
    // Small delay to allow Auth state to settle
    const timer = setTimeout(() => {
      // If user is already logged in (and not anonymous), send them to login logic to handle routing
      if (auth?.currentUser && !auth.currentUser.isAnonymous) {
        router.push('/login');
      } else {
        setIsLoading(false);
      }
    }, 1200);

    return () => clearTimeout(timer);
  }, [auth, router]);

  // 2. Navigation Handler
  const handleSelection = (type: 'traveler' | 'carrier') => {
    // We send everyone to Login. 
    // The mental model is set, now they just need to auth with phone.
    router.push('/login');
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-900" dir="rtl">
        <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="text-white/50 text-sm">جاري تحميل النظام...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden" dir="rtl">
      
      {/* Background Image and Overlay */}
      {bgImage && (
        <Image
          src={bgImage.imageUrl}
          alt={bgImage.description}
          fill
          className="absolute inset-0 -z-10 h-full w-full object-cover"
          data-ai-hint={bgImage.imageHint}
        />
      )}
      <div className="absolute inset-0 -z-10 bg-black/60" />

      <div className="z-10 w-full max-w-md flex flex-col h-full justify-center space-y-10">
        
        {/* Header Section */}
        <div className="space-y-4 text-center animate-in fade-in slide-in-from-top-8 duration-700">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white/10 backdrop-blur-lg rounded-2xl mb-2 border border-white/10 shadow-2xl">
            <MapPin className="w-10 h-10 text-blue-400" />
          </div>
          <h1 className="text-5xl font-black text-white tracking-tight drop-shadow-lg">سفريات</h1>
          <p className="text-blue-200/80 text-lg font-light">بوابتك الآمنة للتنقل الذكي</p>
        </div>

        {/* Action Cards */}
        <div className="grid gap-5 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200">
          
          {/* Traveler Card */}
          <Card 
            className="group cursor-pointer hover:scale-[1.02] active:scale-95 transition-all duration-300 border-none bg-white/10 backdrop-blur-md hover:bg-white/15 shadow-xl"
            onClick={() => handleSelection('traveler')}
          >
            <CardContent className="flex items-center p-6 gap-5">
              <div className="bg-blue-500/20 p-4 rounded-full group-hover:bg-blue-500/30 transition-colors shadow-inner">
                <User className="w-8 h-8 text-blue-200" />
              </div>
              <div className="text-right flex-1">
                <h3 className="text-2xl font-bold text-white mb-1">أنا مسافر</h3>
                <p className="text-blue-200/60 text-sm">أبحث عن رحلة مريحة</p>
              </div>
              <div className="bg-white/5 p-2 rounded-full opacity-50 group-hover:opacity-100 transition-opacity">
                <ArrowLeft className="w-5 h-5 text-white" />
              </div>
            </CardContent>
          </Card>

          {/* Carrier Card */}
          <Card 
            className="group cursor-pointer hover:scale-[1.02] active:scale-95 transition-all duration-300 border-none bg-white/10 backdrop-blur-md hover:bg-white/15 shadow-xl"
            onClick={() => handleSelection('carrier')}
          >
            <CardContent className="flex items-center p-6 gap-5">
              <div className="bg-emerald-500/20 p-4 rounded-full group-hover:bg-emerald-500/30 transition-colors shadow-inner">
                <CarTaxiFront className="w-8 h-8 text-emerald-200" />
              </div>
              <div className="text-right flex-1">
                <h3 className="text-2xl font-bold text-white mb-1">أنا ناقل</h3>
                <p className="text-emerald-200/60 text-sm">أريد استعراض الفرص</p>
              </div>
              <div className="bg-white/5 p-2 rounded-full opacity-50 group-hover:opacity-100 transition-opacity">
                <ArrowLeft className="w-5 h-5 text-white" />
              </div>
            </CardContent>
          </Card>

        </div>

        {/* Footer */}
        <div className="text-center space-y-2 animate-in fade-in duration-1000 delay-500">
            <div className="h-1 w-12 bg-white/10 rounded-full mx-auto"></div>
            <p className="text-white/20 text-xs font-mono">SECURE GATEWAY v2.0</p>
        </div>

      </div>
    </div>
  );
}
