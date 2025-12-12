'use client';

import { Toaster } from '@/components/ui/toaster';
import './globals.css';
import { FirebaseClientProvider } from '@/firebase';
import InstallPrompt from '@/components/install-prompt';
import { GuideTrigger } from '@/components/ai/guide-trigger';
import { ServiceWorkerRegistrar } from '@/components/ServiceWorkerRegistrar';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className="dark" suppressHydrationWarning>
      <head>
        <title>safaryat</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
        <meta name="description" content="منصة safaryat لإدارة الرحلات والحجوزات بسهولة." />
        <meta name="theme-color" content="#1F0A10" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="https://i.postimg.cc/13q2m8G2/safar-logo.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body antialiased">
        <FirebaseClientProvider>
          <ServiceWorkerRegistrar />
          {children}
          <InstallPrompt />
          <GuideTrigger />
          <Toaster />
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
