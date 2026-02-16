'use client';
import { AppLayout } from '@/components/app-layout';
import type { ReactNode } from 'react';

export default function TravelerRootLayout({ children }: { children: ReactNode }) {
  return <AppLayout>{children}</AppLayout>;
}
