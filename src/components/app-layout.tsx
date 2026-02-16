'use client';
import { type ReactNode } from 'react';

// This component has been deprecated. Its logic was moved to /src/app/(traveler)/layout.tsx
// It's kept as a simple pass-through to prevent breaking potential (though unlikely) imports.
export function AppLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
