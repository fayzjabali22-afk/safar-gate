'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Ship, MapPinned, ArrowLeft } from 'lucide-react'; // أيقونات تعبر عن السفر
import { PlaceHolderImages } from '@/lib/placeholder-images'; // تأكد من وجود مكتبة الصور أو استبدل الرابط
import { Logo } from '@/components/logo';
import { useRouter } from 'next/navigation';

export default function LandingScreen() {
    const router = useRouter();
  // صورة الخلفية (اختياري)
  const bgImage = PlaceHolderImages.find((img) => img.id === 'login-background');

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center p-4" dir="rtl">
      
      {/* 1. الخلفية */}
      {bgImage && (
        <Image
          src={bgImage.imageUrl}
          alt="Safar Gate Background"
          fill
          className="absolute inset-0 -z-10 h-full w-full object-cover opacity-90"
          priority
          data-ai-hint={bgImage.imageHint}
        />
      )}
      <div className="absolute inset-0 -z-10 bg-black/60 backdrop-blur-[2px]" />

      {/* 2. المحتوى الرئيسي */}
      <div className="w-full max-w-4xl z-10 flex flex-col items-center gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
        
        {/* الشعار والترحيب */}
        <div className="text-center space-y-2">
            <div className="flex justify-center mb-4"><Logo /></div>
            <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight">
              بوابتك للسفر البري
            </h1>
            <p className="text-lg text-gray-200 max-w-lg mx-auto">
              منصة "سفريات" الأولى لربط المسافرين بأفضل شركات النقل والسائقين المحترفين.
            </p>
        </div>

        {/* 3. بطاقات اختيار الدور */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl mt-4">
          
          {/* بطاقة المسافر */}
          <Card className="group relative overflow-hidden border-white/10 bg-white/10 hover:bg-white/20 transition-all duration-300 cursor-pointer backdrop-blur-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-white">
                <MapPinned className="h-8 w-8 text-primary" />
                مسافر
              </CardTitle>
              <CardDescription className="text-gray-300">
                أبحث عن رحلة آمنة ومريحة
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/login?role=traveler" className="absolute inset-0 z-20">
                <span className="sr-only">دخول كمسافر</span>
              </Link>
              <Button className="w-full gap-2 bg-primary/90 hover:bg-primary text-primary-foreground group-hover:translate-x-1 transition-transform">
                حجز رحلة جديدة <ArrowLeft className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>

          {/* بطاقة الناقل */}
          <Card className="group relative overflow-hidden border-white/10 bg-white/10 hover:bg-white/20 transition-all duration-300 cursor-pointer backdrop-blur-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-white">
                <Ship className="h-8 w-8 text-amber-500" />
                ناقل / سائق
              </CardTitle>
              <CardDescription className="text-gray-300">
                أملك مركبة وأبحث عن ركاب
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/login?role=carrier" className="absolute inset-0 z-20">
                 <span className="sr-only">دخول كناقل</span>
              </Link>
              <Button variant="outline" className="w-full gap-2 border-amber-500 text-amber-500 hover:bg-amber-500 hover:text-white group-hover:translate-x-1 transition-transform">
                تسجيل رحلاتي <ArrowLeft className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
