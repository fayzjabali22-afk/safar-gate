"use client";

import { CarrierLayout } from '@/components/carrier/carrier-layout';
import type { ReactNode } from 'react';

// [SC-288] Sovereign Carrier Wrapper: Enforces Protocol 2 (Sovereign UX)
export default function CarrierRootLayout({ children }: { children: ReactNode }) {
  return <CarrierLayout>{children}</CarrierLayout>;
}
