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
      {/* Zero Latency Protocol: New Sovereign SVG Logo */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 380 100"
        className="h-12 w-auto"
        fill="none"
      >
        {/* The "S" Road Symbol */}
        <path
          d="M63.6,18.3C52.5,14.6,39.7,18,31,26.7c-10.3,10.3-11.4,26.9-2.6,38.2c7.3,9.3,19.1,13.6,30.2,10.7
             C47.5,72.7,35.5,67.6,28,59C20.6,50.4,20.4,37.3,27.4,27.8c4.6-6.3,11.5-10.4,19.3-11.8"
          fill="#4A909A" 
        />
        <path
          d="M74.7,21.7C63.6,18,50.8,21.4,42.1,30.1c-10.3,10.3-11.4,26.9-2.6,38.2c7.3,9.3,19.1,13.6,30.2,10.7
             C58.6,76.1,46.6,71,39.1,62.4c-7.4-8.6-7.2-21.7-0.2-31.2c4.6-6.3,11.5-10.4,19.3-11.8"
          fill="#3E767F"
        />

        {/* SAFARYAT Text */}
        <text
          x="90"
          y="65"
          fontFamily="Arial, sans-serif"
          fontWeight="bold"
          fontSize="50"
          fill="#B93C3C" 
          letterSpacing="-1"
        >
          S<tspan dx="-5">A</tspan><tspan dx="-5">F</tspan><tspan dx="-2">A</tspan><tspan dx="-5">RY</tspan><tspan dx="-5">A</tspan><tspan dx="-5">T</tspan>
        </text>

        {/* LAND TRAVEL BOOKING Text */}
        <text
          x="92"
          y="90"
          fontFamily="Arial, sans-serif"
          fontWeight="normal"
          fontSize="18"
          fill="#4A909A" 
          letterSpacing="1"
        >
          LAND TRAVEL BOOKING
        </text>
      </svg>
    </div>
  );
}
