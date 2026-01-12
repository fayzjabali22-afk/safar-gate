'use client';

import { Toaster } from '@/components/ui/toaster';
import './globals.css';
import { FirebaseClientProvider } from '@/firebase';
import InstallPrompt from '@/components/install-prompt';
import { useEffect } from 'react';
import { AskAiTrigger } from '@/components/ai/ask-ai-trigger';
import { setupNotifications } from '@/lib/notification-manager';
import { useUser } from '@/firebase';
import { PlaceHolderImages } from '@/lib/placeholder-images';


function NotificationSetup() {
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    if (!isUserLoading && user) {
      setupNotifications();
    }
  }, [user, isUserLoading]);

  return null; 
}


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const logoImage = PlaceHolderImages.find((img) => img.id === 'safar-logo');

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => console.log('Service Worker registered:', registration.scope))
        .catch((error) => console.error('Service Worker registration failed:', error));
    }
  }, []);

  return (
    <html lang="ar" dir="rtl" className="dark" suppressHydrationWarning>
      <head>
        <title>Safar Gate</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, user-scalable=no" />
        <meta name="description" content="منصة Safar Gate لإدارة الرحلات والحجوزات بسهولة." />
        <meta name="theme-color" content="#beae77" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="manifest" href="/manifest.json" />
        {logoImage && <link rel="apple-touch-icon" href={logoImage.imageUrl} />}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body antialiased">
        <FirebaseClientProvider>
          <NotificationSetup />
          {children}
          <InstallPrompt />
          <AskAiTrigger />
          <Toaster />
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
