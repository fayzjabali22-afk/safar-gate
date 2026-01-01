import type { Metadata, Viewport } from "next";
import './globals.css';
import AppProviders from '@/components/layout/app-providers';

// 1. Viewport settings - separated according to modern Next.js standards
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false, // Prevents zooming to give a native app feel
  viewportFit: "cover", // Fills the entire screen (including the notch area)
  themeColor: "#beae77",
};

// 2. Metadata - works exclusively from the server
export const metadata: Metadata = {
  title: "Safar Gate",
  description: "Safar Gate platform for organizing land trips",
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.ico",
    apple: "/icons/icon-192x192.png", // Apple icon
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Safar Gate",
  },
  formatDetection: {
    telephone: false, // Prevent automatic conversion of numbers to links
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className="dark" suppressHydrationWarning>
      <head>
        {/* Font links remain here as they are static */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body antialiased selection:bg-accent selection:text-accent-foreground">
        {/* Calling the client wrapper that contains Firebase and Logic */}
        <AppProviders>
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
