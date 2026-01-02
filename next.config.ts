import type { NextConfig } from "next";
import withPWA from "next-pwa";

const pwaConfig = withPWA({
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: true, // تم التجميد الكامل والمؤقت بأمر من المستشار
  // عزل وتأمين: عدم تخزين أي بيانات تتعلق بالرادار أو الـ API الحية
  buildExcludes: [/middleware-manifest\.json$/, /radar-.*$/, /tracking-.*$/],
});

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};

export default pwaConfig(nextConfig);
