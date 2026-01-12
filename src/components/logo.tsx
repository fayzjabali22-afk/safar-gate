'use client';

import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative z-[100] flex items-center justify-center select-none',
        className
      )}
    >
      {/* PROTOCOL 33: DIGITAL REPLICA
         تم رسم الشعار برمجياً بناءً على الصورة المرجعية المستلمة.
         - الأيقونة: الطريق الملتوي (S-Shape).
         - الألوان: مطابقة للهوية البصرية (الأحمر القرميدي والتركواز).
         - الأداء: تحميل فوري (0ms).
      */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 300 80"
        className="h-16 w-auto cursor-pointer transition-transform duration-200 hover:scale-105 active:scale-95"
        role="img"
        aria-label="Safaryat Logo"
      >
        {/* === 1. أيقونة الطريق (The Road Icon) === */}
        <g transform="translate(10, 10) scale(0.8)">
            {/* المسار الأيسر للطريق */}
            <path 
                d="M20 60 Q 40 60 50 40 T 70 10" 
                fill="none" 
                stroke="#3a7ca5" 
                strokeWidth="8" 
                strokeLinecap="round"
            />
            {/* المسار الأيمن للطريق (يخلق تأثير الحركة) */}
            <path 
                d="M35 65 Q 55 65 65 45 T 85 15" 
                fill="none" 
                stroke="#164e63" 
                strokeWidth="8" 
                strokeLinecap="round"
                opacity="0.8"
            />
        </g>

        {/* === 2. النص الرئيسي: SAFARYAT === */}
        {/* استخدام خط عريض ولون أحمر قرميدي مطابق للصورة */}
        <text
          x="85"
          y="45"
          fontFamily="Arial, Helvetica, sans-serif"
          fontWeight="900"
          fontSize="38"
          fill="#9f1239" 
          letterSpacing="1"
          style={{ textTransform: 'uppercase' }}
        >
          SAFARYAT
        </text>

        {/* === 3. الشعار الفرعي: LAND TRAVEL BOOKING === */}
        {/* لون تركواز/رمادي مطابق للصورة */}
        <text
          x="88"
          y="65"
          fontFamily="Arial, Helvetica, sans-serif"
          fontWeight="500"
          fontSize="10"
          fill="#3a7ca5"
          letterSpacing="2.5"
          style={{ textTransform: 'uppercase' }}
        >
          LAND TRAVEL BOOKING
        </text>
      </svg>
    </div>
  );
}
