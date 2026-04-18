import { NextIntlClientProvider } from 'next-intl';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import './globals.css';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import AppProviders from '@/components/layout/app-providers';
import { NetworkIndicator } from '@/components/layout/network-indicator';
import { PwaInstallPrompt } from '@/components/layout/pwa-install-prompt';
import type { Metadata, Viewport } from 'next';
import { Tajawal } from 'next/font/google';

const tajawal = Tajawal({
  subsets: ['arabic'],
  weight: ['400', '700'],
  display: 'swap',
  variable: '--font-tajawal',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#1F0A10',
  viewportFit: 'cover',
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params
}: {
  params: { locale: string };
}): Promise<Metadata> {
  const isAr = params.locale === 'ar';

  return {
    title: isAr ? 'سفريات — الوسيط الأول للسفر البري' : 'Safaryat — #1 Overland Travel Broker',
    description: isAr
      ? 'احجز رحلتك البرية بسهولة مع أفضل الناقلين بأسعار شفافة في جميع أنحاء المنطقة'
      : 'Book your overland trip with trusted carriers at transparent prices across the region.',
    manifest: '/manifest.json',
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title: 'سفريات',
      startupImage: '/icons/icon-512x512.png'
    },
    formatDetection: {
      telephone: false,
    },
    icons: {
      apple: '/icons/icon-192x192.png',
      shortcut: '/icons/icon-192x192.png',
    }
  };
}

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  const { locale } = params;

  if (!routing.locales.includes(locale as any)) {
    notFound();
  }

  const messages = (await import(`@/messages/${locale}.json`)).default;
  const isRTL = locale === 'ar';

  return (
    <html lang={locale} dir={isRTL ? 'rtl' : 'ltr'} className="dark" suppressHydrationWarning>
      <head>
        {/* [SC-572] Sovereign PWA & Apple Specific Tags */}
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
        
        {/* [P13] Sovereign Service Worker Heartbeat Registration */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(function(reg) {
                    console.log('Safar-Gate Heartbeat: Active', reg.scope);
                  }).catch(function(err) {
                    console.error('Safar-Gate Heartbeat: Muted', err);
                  });
                });
              }
            `,
          }}
        />

        {/* [PROTOCOL 20] Chunk Error Auto-Recovery Pulse */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.addEventListener('error', function(e) {
                if (e.message && e.message.includes('ChunkLoadError')) {
                  const lastReload = localStorage.getItem('safar_last_reload');
                  const now = Date.now();
                  if (!lastReload || now - parseInt(lastReload) > 10000) {
                    localStorage.setItem('safar_last_reload', now.toString());
                    window.location.reload();
                  }
                }
              });
            `,
          }}
        />
      </head>
      <body className={`${tajawal.variable} font-body antialiased min-h-screen bg-background`}>
        <NextIntlClientProvider messages={messages} locale={locale}>
          <AppProviders>
            <NetworkIndicator />
            {children}
            <PwaInstallPrompt />
          </AppProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
