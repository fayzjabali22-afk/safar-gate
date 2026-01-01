
import type { Metadata, Viewport } from "next";
import SmartRedirectPage from './redirect-page'; // Renamed to avoid conflict

// PWA and SEO Metadata - Now correctly placed in a Server Component
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false, 
  viewportFit: "cover", 
  themeColor: "#beae77",
};

export const metadata: Metadata = {
  title: "Safar Gate",
  description: "بوابة السفر الدولية",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Safar Gate",
  },
  formatDetection: {
    telephone: false, 
  },
   icons: {
    apple: "/icons/icon-192x192.png",
  },
};

export default function Page() {
  return <SmartRedirectPage />;
}
