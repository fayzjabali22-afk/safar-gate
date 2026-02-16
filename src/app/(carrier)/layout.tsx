"use client";

import { CarrierLayout } from '@/components/carrier/carrier-layout';
import type { ReactNode } from 'react';

export default function CarrierRootLayout({ children }: { children: ReactNode }) {
  return <CarrierLayout>{children}</CarrierLayout>;
}
