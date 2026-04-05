
import { NextIntlClientProvider } from 'next-intl';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import './globals.css';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import AppProviders from '@/components/layout/app-providers';
import { NetworkIndicator } from '@/components/layout/network-indicator';
import { PwaInstallPrompt } from '@/components/layout/pwa-install-prompt';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/**
 * @layout LocaleLayout
 * @description THE REINFORCED SOVEREIGN SHELL (SC-806 V6.0 - TRIANGLE CHECK)
 * [SC-806 V6.0]: Optimized for Core Web Vitals (Anti-CLS) and PWA persistence.
 * [SCR-961]: Adjusted for Next.js 14 compatibility (params is an object, not a promise).
 */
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
  const logoImage = PlaceHolderImages.find((img) => img.id === 'safar-logo');
  const isRTL = locale === 'ar';

  return (
    <html lang={locale} dir={isRTL ? 'rtl' : 'ltr'} className="dark" suppressHydrationWarning>
      <head>
        <title>Safar Gate - بوابة سفر</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
        <meta name="description" content="Smart Travel Brokerage - وساطة سفر ذكية" />
        <meta name="theme-color" content="#321118" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="manifest" href="/manifest.json" />
        {logoImage && <link rel="apple-touch-icon" href={logoImage.imageUrl} />}

        <meta name="application-name" content="Safar Gate" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Safar Gate" />

        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700&display=swap"
          rel="stylesheet"
        />

        {/* [SC-572] Sovereign Auto-Recovery: Prevents ChunkLoadError white-screens */}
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
      <body className="font-body antialiased min-h-screen bg-background ">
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
