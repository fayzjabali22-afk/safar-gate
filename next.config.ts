import type { NextConfig } from "next";
import withPWA from "next-pwa";

const pwaConfig = withPWA({
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: false, // SOVEREIGN COMMAND: Offline capabilities enabled.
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
