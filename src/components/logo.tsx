'use client';

import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative z-[100] flex items-center justify-center',
        className
      )}
    >
      {/* Zero Latency Protocol: 
         تم تحويل اللوجو إلى SVG مباشر. 
         لا روابط خارجية (بطيئة) ولا ملفات مفقودة.
         يظهر فوراً بدقة عالية.
      */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 200 60" // أبعاد الشعار
        className="h-12 w-auto cursor-pointer hover:scale-105 transition-transform duration-200"
        fill="none"
      >
        {/* أيقونة الحافلة/السفر */}
        <path
          d="M40 15L10 15C7.23858 15 5 17.2386 5 20V45C5 47.7614 7.23858 50 10 50H40C42.7614 50 45 47.7614 45 45V20C45 17.2386 42.7614 15 40 15Z"
          fill="#F59E0B" // لون ذهبي
        />
        <path
           d="M15 25H35M15 35H35"
           stroke="white"
           strokeWidth="3"
           strokeLinecap="round"
        />
        
        {/* النص العربي: سفريات */}
        <text
          x="60"
          y="40"
          fontFamily="sans-serif"
          fontWeight="bold"
          fontSize="32"
          fill="white" // لون النص أبيض ليناسب الخلفية الداكنة
          textAnchor="start"
          style={{ direction: 'rtl' }}
        >
          سفريات
        </text>
      </svg>
    </div>
  );
}
