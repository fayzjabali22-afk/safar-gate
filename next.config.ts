/** @type {import('next').NextConfig} */
const createNextIntlPlugin = require('next-intl/plugin');
const withNextIntl = createNextIntlPlugin();

const withPWA = require('next-pwa')({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  skipWaiting: true,
  runtimeCaching: [
    {
      urlPattern: /^https:\/\/firestore\.googleapis\.com\/.*/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'sovereign-firestore-cache',
        expiration: {
          maxEntries: 200,
          maxAgeSeconds: 24 * 60 * 60,
        },
      },
    },
    {
      urlPattern: /^https:\/\/fonts\.(?:googleapis)\.com\/.*/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'google-fonts',
        expiration: {
          maxEntries: 4,
          maxAgeSeconds: 365 * 24 * 60 * 60,
        },
      },
    },
  ],
});

const nextConfig = {
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: true, 
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    // [SCR-988]: Nuclear Isolation for Genkit and Telemetry to prevent vendor-chunk errors
    serverComponentsExternalPackages: [
      'firebase-admin',
      'jose',
      'undici',
      'node-fetch',
      'genkit',
      '@genkit-ai/google-genai',
      '@genkit-ai/ai',
      '@genkit-ai/core',
      '@genkit-ai/flow',
      '@genkit-ai/dotprompt',
      'require-in-the-middle',
      'import-in-the-middle',
      '@opentelemetry/sdk-node',
      '@opentelemetry/api',
      '@opentelemetry/resources',
      '@opentelemetry/semantic-conventions',
      '@opentelemetry/sdk-trace-base',
    ],
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'firebasestorage.googleapis.com', pathname: '**' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com', pathname: '**' },
      { protocol: 'https', hostname: 'images.unsplash.com', pathname: '**' },
      { protocol: 'https', hostname: 'i.postimg.cc', pathname: '**' }
    ],
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // [SCR-988]: Hardened barrier to prevent client-side leakage of server-heavy packages
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        perf_hooks: false,
        async_hooks: false,
        dns: false,
        child_process: false,
      };
    }
    return config;
  },
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
};

module.exports = withNextIntl(withPWA(nextConfig));
