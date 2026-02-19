
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/logo';
import { ShipWheel, Home, ArrowRight } from 'lucide-react';

/**
 * @file src/app/not-found.tsx
 * @description SOVEREIGN 404 PAGE [CMD-340]
 * Provides a branded experience when a user hits a ghost route.
 * Keeps the layout (including the AI Assistant) active.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center p-6 text-center space-y-8 animate-in fade-in duration-700">
      <div className="space-y-4">
        <div className="flex justify-center">
          <Logo />
        </div>
        <div className="relative">
          <ShipWheel className="h-24 w-24 text-primary/20 animate-spin-slow mx-auto" />
          <h1 className="absolute inset-0 flex items-center justify-center text-6xl font-black text-primary opacity-80">
            404
          </h1>
        </div>
      </div>

      <div className="space-y-2 max-w-md">
        <h2 className="text-2xl font-bold text-foreground">يبدو أنك انحرفت عن المسار!</h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          الصفحة التي تبحث عنها غير موجودة في خريطة "سفريات" السيادية. ربما تم نقل الرحلة أو أن الرابط غير دقيق.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 w-full max-w-sm">
        <Button asChild className="flex-1 gap-2 h-12 text-lg font-bold shadow-lg">
          <Link href="/">
            <Home className="h-5 w-5" />
            العودة للرئيسية
          </Link>
        </Button>
        <Button asChild variant="outline" className="flex-1 gap-2 h-12">
          <Link href="/login">
            <ArrowRight className="h-5 w-5" />
            بوابة الدخول
          </Link>
        </Button>
      </div>

      <div className="pt-8 opacity-30">
        <p className="text-[10px] font-mono tracking-widest uppercase">
          Safar Gate • Operational Security
        </p>
      </div>
      
      <style jsx global>{`
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 12s linear infinite;
        }
      `}</style>
    </div>
  );
}
