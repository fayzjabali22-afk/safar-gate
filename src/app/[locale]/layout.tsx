import { NextIntlClientProvider } from 'next-intl';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import './globals.css';
import AppProviders from '@/components/layout/app-providers';
import { NetworkIndicator } from '@/components/layout/network-indicator';
import { PwaInstallPrompt } from '@/components/layout/pwa-install-prompt';
import { NotificationSetup } from '@/components/notification-setup';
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
    },
    formatDetection: {
      telephone: false,
    },
    icons: {
      apple: '/icons/icon-192x192.png',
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
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
      </head>
      <body className={`${tajawal.variable} font-body antialiased min-h-screen bg-background`} suppressHydrationWarning>
        <NextIntlClientProvider messages={messages} locale={locale}>
          <AppProviders>
            <NetworkIndicator />
            <NotificationSetup />
            {children}
            <PwaInstallPrompt />
          </AppProviders>
        </NextIntlClientProvider>

        {/* [P13] Sovereign Service Worker Registration - Fixed for hydration stability */}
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
      </body>
    </html>
  );
}
