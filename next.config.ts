import type { NextConfig } from "next";
import withPWA from "next-pwa";

/**
 * @file next.config.ts
 * @description THE SOVEREIGN BUILD MANIFEST [SC-461]
 * Protocol 13: Enforcing PWA standards for Standalone experience.
 * Optimized for maximum efficiency and silent development.
 */

const pwaConfig = withPWA({
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === "development",
  buildExcludes: [/middleware-manifest\.json$/],
});

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  // Ensure we don't leak server logic to the client unnecessarily
  env: {
    NEXT_PUBLIC_SOVEREIGN_STATUS: "DIAMOND_STERILE",
  }
};

export default pwaConfig(nextConfig);
