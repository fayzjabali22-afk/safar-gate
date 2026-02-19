
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { MapPinned, ArrowLeft, Bus } from 'lucide-react';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Logo } from '@/components/logo';

/**
 * @file src/components/landing-screen.tsx
 * @description SOVEREIGN LANDING [STERILIZED CMD-342]
 * Unified entrance point. SSOT for all login links.
 */
export default function LandingScreen() {
  const bgImage = PlaceHolderImages.find((img) => img.id === 'login-background');

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center p-4 overflow-hidden" dir="rtl">
      {bgImage && <Image src={bgImage.imageUrl} alt="Background" fill className="absolute inset-0 -z-10 object-cover opacity-90" priority />}
      <div className="absolute inset-0 -z-10 bg-black/60 backdrop-blur-[2px]" />

      <div className="w-full max-w-5xl z-10 flex flex-col items-center gap-6 animate-in fade-in duration-700">
        <div className="text-center space-y-4 mb-4">
          <Logo />
          <h1 className="text-4xl md:text-6xl font-black text-white drop-shadow-lg">بوابتك للسفر البري</h1>
          <p className="text-lg text-gray-200 max-w-lg mx-auto">الوسيط الأول لربط المسافرين بالناقلين المحترفين بكل أمان.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl mt-2 px-4">
          <Card className="group relative overflow-hidden border-white/10 bg-white/5 hover:bg-white/10 transition-all cursor-pointer backdrop-blur-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-white text-2xl">
                <MapPinned className="h-8 w-8 text-primary" /> مسافر
              </CardTitle>
              <CardDescription className="text-gray-300">أبحث عن رحلة آمنة لوجهتي</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/login?role=traveler" className="absolute inset-0 z-20" />
              <Button className="w-full gap-2 text-lg h-12">حجز رحلة <ArrowLeft className="h-5 w-5" /></Button>
            </CardContent>
          </Card>

          <Card className="group relative overflow-hidden border-white/10 bg-white/5 hover:bg-white/10 transition-all cursor-pointer backdrop-blur-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-white text-2xl">
                <Bus className="h-8 w-8 text-amber-500" /> ناقل / سائق
              </CardTitle>
              <CardDescription className="text-gray-300">أملك مركبة وأبحث عن ركاب</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/login?role=carrier" className="absolute inset-0 z-20" />
              <Button variant="outline" className="w-full text-amber-500 border-amber-500 text-lg h-12 bg-transparent">تسجيل رحلاتي</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
