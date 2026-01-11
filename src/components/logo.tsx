'use client';

import { cn } from '@/lib/utils';
// import Image from 'next/image'; // سنقوم بتجميد هذا حالياً لتفادي إعدادات السيرفر

export function Logo({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative z-[100] flex items-center justify-center w-fit h-auto',
        className
      )}
    >
      {/* تم استبدال Image بـ img لتجنب قيود الروابط الخارجية وتفادي إعادة تشغيل السيرفر */}
      <img
        src="https://i.postimg.cc/7ZwPgpD6/lwjw-sfryat.png"
        alt="safaryat Logo"
        width={145}
        height={125}
        className="object-contain h-auto max-h-[80px] w-auto max-w-full cursor-pointer transition-transform duration-200 active:scale-95"
      />
    </div>
  );
}
