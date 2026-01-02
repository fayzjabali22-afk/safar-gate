import type { Metadata, Viewport } from "next";
import './globals.css';
import AppProviders from '@/components/layout/app-providers';

// 1. تعريف إعدادات العرض (Viewport) - تم فصلها حسب معايير Next.js الحديثة
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false, // يمنع التكبير ليعطي ملمس التطبيق الأصلي
  viewportFit: "cover", // يملأ الشاشة بالكامل (بما في ذلك منطقة النوتش)
  themeColor: "#beae77",
};

// 2. تعريف البيانات الوصفية (Metadata) - تعمل من الخادم حصراً
export const metadata: Metadata = {
  title: "Safar Gate",
  description: "منصة بوابة سفر لتنظيم الرحلات البرية",
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.ico",
    apple: "/icons/icon-192x192.png", // أيقونة آبل
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Safar Gate",
  },
  formatDetection: {
    telephone: false, // منع تحويل الأرقام لروابط تلقائياً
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
        {/* روابط الخطوط تبقى هنا لأنها ثابتة */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body antialiased selection:bg-accent selection:text-accent-foreground">
        {/* استدعاء غلاف العميل الذي يحتوي على Firebase و Logic */}
        <AppProviders>
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
