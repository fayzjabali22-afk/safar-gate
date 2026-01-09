'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/firebase'; 
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, CarTaxiFront, User, ArrowLeft } from 'lucide-react';
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Logo } from '@/components/logo';

export default function LandingPage() {
  const router = useRouter();
  const auth = useAuth();
  const [isLoading, setIsLoading] = useState(true); 
  const bgImage = PlaceHolderImages.find((img) => img.id === 'login-background');

  useEffect(() => {
    const timer = setTimeout(() => {
      if (auth?.currentUser && !auth.currentUser.isAnonymous) {
        router.push('/login');
      } else {
        setIsLoading(false);
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [auth, router]);

  const handleSelection = (type: 'traveler' | 'carrier') => {
    // Both go to login, where Phone Number is the key. 
    // The selection here is a visual guide for the user.
    router.push(type === 'traveler' ? '/login' : '/carrier-login');
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-900" dir="rtl">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 relative overflow-hidden" dir="rtl">
      
      {bgImage && (
        <Image
          src={bgImage.imageUrl}
          alt={bgImage.description}
          fill
          className="absolute inset-0 -z-10 h-full w-full object-cover"
          data-ai-hint="city night"
          priority
        />
      )}
      <div className="absolute inset-0 -z-10 bg-black/60" />

      <div className="z-10 w-full max-w-md flex flex-col h-full justify-center space-y-12">
        
        <div className="flex flex-col items-center justify-center animate-in fade-in slide-in-from-top-8 duration-700">
          <Logo className="w-64 h-32 mb-4" />
          <p className="text-blue-100/90 text-lg font-light tracking-wide">بوابتك الآمنة للتنقل الذكي</p>
        </div>

        <div className="grid gap-5 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200">
          
          <Card 
            className="group cursor-pointer hover:scale-[1.02] active:scale-95 transition-all duration-300 border-white/10 bg-white/10 backdrop-blur-md hover:bg-white/20 shadow-xl"
            onClick={() => handleSelection('traveler')}
          >
            <CardContent className="flex items-center p-6 gap-5">
              <div className="bg-blue-500/20 p-4 rounded-full group-hover:bg-blue-500/30 transition-colors shadow-inner">
                <User className="w-8 h-8 text-blue-200" />
              </div>
              <div className="text-right flex-1">
                <h3 className="text-2xl font-bold text-white mb-1">أنا مسافر</h3>
                <p className="text-blue-200/70 text-sm">أبحث عن رحلة مريحة</p>
              </div>
              <ArrowLeft className="w-5 h-5 text-white/50 group-hover:text-white transition-colors" />
            </CardContent>
          </Card>

          <Card 
            className="group cursor-pointer hover:scale-[1.02] active:scale-95 transition-all duration-300 border-white/10 bg-white/10 backdrop-blur-md hover:bg-white/20 shadow-xl"
            onClick={() => handleSelection('carrier')}
          >
            <CardContent className="flex items-center p-6 gap-5">
              <div className="bg-emerald-500/20 p-4 rounded-full group-hover:bg-emerald-500/30 transition-colors shadow-inner">
                <CarTaxiFront className="w-8 h-8 text-emerald-200" />
              </div>
              <div className="text-right flex-1">
                <h3 className="text-2xl font-bold text-white mb-1">أنا ناقل</h3>
                <p className="text-emerald-200/70 text-sm">أريد استعراض الفرص</p>
              </div>
              <ArrowLeft className="w-5 h-5 text-white/50 group-hover:text-white transition-colors" />
            </CardContent>
          </Card>

        </div>

        <div className="text-center">
            <p className="text-white/20 text-xs font-mono">SECURE GATEWAY v2.1</p>
        </div>

      </div>
    </div>
  );
}
