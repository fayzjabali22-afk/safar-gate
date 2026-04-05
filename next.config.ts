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
    // [SCR-987]: THE REINFORCED MODULAR SHIELD (DIAMOND)
    // Absolute isolation of server-only modules to eradicate 1682.js and telemetry errors.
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
      'import-in-the-middle',
      'firebase-admin',
      'jose',
      'pino-pretty',
      'thread-stream',
      'debug',
      'ms',
      '@opentelemetry/api',
      '@opentelemetry/sdk-node',
      '@opentelemetry/instrumentation',
      '@opentelemetry/resources',
      '@opentelemetry/semantic-conventions',
      '@opentelemetry/sdk-trace-base',
      '@opentelemetry/sdk-trace-node'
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
  webpack: (config: any, { isServer }: { isServer: boolean }) => {
    // [SCR-987]: Webpack Artery Protection & Chunk Integrity
    if (!isServer) {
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
    
    // Direct external enforcement for binary modules
    config.externals.push({
      'utf-8-validate': 'commonjs utf-8-validate',
      'bufferutil': 'commonjs bufferutil',
    });

    return config;
  },
  logging: {
    fetches: {
      fullUrl: true,
    },
  },
};

module.exports = withNextIntl(withPWA(nextConfig));
