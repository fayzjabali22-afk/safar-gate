/** @type {import('next').NextConfig} */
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
      urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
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
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    // [SCR-977]: Optimized External Shield - Relies on official Next.js resolution logic
    // Prevents chunk corruption by avoiding conflicting manual webpack.externals
    serverComponentsExternalPackages: [
      'genkit', 
      '@genkit-ai/ai',
      '@genkit-ai/core',
      '@genkit-ai/dotprompt',
      '@genkit-ai/flow',
      '@genkit-ai/google-genai', 
      '@genkit-ai/util',
      '@google/generative-ai',
      'wav',
      'undici',
      'node-fetch',
      'require-in-the-middle',
      '@opentelemetry/api',
      '@opentelemetry/sdk-node',
      '@opentelemetry/instrumentation'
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
};

module.exports = withPWA(nextConfig);
