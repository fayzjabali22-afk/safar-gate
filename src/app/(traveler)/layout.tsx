"use client";

import { AppLayout } from '@/components/app-layout';
import type { ReactNode } from 'react';

// [SC-287] Sovereign Wrapper: Delegates logic to the Shared Component
export default function TravelerLayout({ children }: { children: ReactNode }) {
  return <AppLayout>{children}</AppLayout>;
}
