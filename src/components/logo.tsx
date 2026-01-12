'use client';

import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative z-[100] flex items-center justify-center w-fit h-auto',
        className
      )}
    >
      {/* SOVEREIGN FIX: Switched to a local, reliable image path to ensure instant loading. */}
      <img
        src="/logo.png" 
        alt="Safar Gate Logo"
        width={145}
        height={125}
        className="object-contain h-auto max-h-[80px] w-auto max-w-full cursor-pointer transition-transform duration-200 active:scale-95"
      />
    </div>
  );
}
