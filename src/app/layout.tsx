'use client';

import { Toaster } from '@/components/ui/toaster';
import './globals.css';
import { FirebaseClientProvider } from '@/firebase';
import InstallPrompt from '@/components/install-prompt';
import { AskAiTrigger } from '@/components/ai/ask-ai-trigger';
import { NextIntlClientProvider } from 'next-intl';
import messages from '@/messages/ar.json';
import { NotificationSetup } from '@/components/notification-setup';

/**
 * @file src/app/layout.tsx
 * @description THE SOVEREIGN ROOT [STERILIZED SC-427]
 * Protocol 20: Immune System Activated.
 * Injected NotificationSetup to activate the system's nervous system.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <html lang="ar" dir="rtl" className="dark" suppressHydrationWarning>
      <head>
        <title>Safar Gate</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
        <meta name="description" content="Smart Travel Brokerage" />
        <meta name="theme-color" content="#10b981" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="https://i.postimg.cc/13q2m8G2/safar-logo.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="SafarGate" />
        <meta name="format-detection" content="telephone=no" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body antialiased">
        <NextIntlClientProvider locale="ar" messages={messages}>
          <FirebaseClientProvider>
            {children}
            <NotificationSetup />
            <InstallPrompt />
            <AskAiTrigger />
            <Toaster />
          </FirebaseClientProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
