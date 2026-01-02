'use client';
import './globals.css';
import AppProviders from '@/components/layout/app-providers';

// The metadata has been removed to prevent conflict with the client-side page.
// This is a temporary measure to ensure the application builds and runs.

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className="dark" suppressHydrationWarning>
      <head>
        {/* Static links are safe here */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700&display=swap"
          rel="stylesheet"
        />
         <title>Safar Gate</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
        <meta name="description" content="منصة بوابة سفر لتنظيم الرحلات البرية" />
        <meta name="theme-color" content="#beae77" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
      </head>
      <body className="font-body antialiased selection:bg-accent selection:text-accent-foreground">
        <AppProviders>
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
