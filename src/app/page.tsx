
'use client';

import SmartRedirectPage from './redirect-page';

// This page now directly renders the client component responsible for redirection,
// removing the conflicting metadata exports that caused the Internal Server Error.
// The metadata is correctly handled by the root layout.
export default function Page() {
  return <SmartRedirectPage />;
}
