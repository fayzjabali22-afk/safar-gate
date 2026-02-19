
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ShipWheel, Home, ArrowRight } from 'lucide-react';

/**
 * @file src/app/not-found.tsx
 * @description SOVEREIGN 404 PAGE [STERILIZED CMD-342]
 * Cleaned of all spaghetti styles and ghost references.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center p-6 text-center space-y-8 animate-in fade-in">
      <div className="relative">
        <ShipWheel className="h-24 w-24 text-primary/20 animate-spin-slow" />
        <h1 className="absolute inset-0 flex items-center justify-center text-5xl font-black text-primary">404</h1>
      </div>

      <div className="space-y-2 max-w-md">
        <h2 className="text-2xl font-bold">انحراف عن المسار!</h2>
        <p className="text-muted-foreground text-sm">هذه الصفحة غير موجودة في خريطة "سفريات" السيادية.</p>
      </div>

      <div className="flex gap-4 w-full max-w-sm">
        <Button asChild className="flex-1 gap-2 h-12 font-bold shadow-lg">
          <Link href="/"><Home className="h-5 w-5" /> الرئيسية</Link>
        </Button>
        <Button asChild variant="outline" className="flex-1 h-12">
          <Link href="/login">بوابة الدخول</Link>
        </Button>
      </div>
      
      <style jsx global>{`
        @keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .animate-spin-slow { animation: spin-slow 12s linear infinite; }
      `}</style>
    </div>
  );
}
