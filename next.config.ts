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
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    // [SCR-966]: Reinforced Externals Shield for Next.js 14 stability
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
      'node-fetch'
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
    // [SCR-966]: Nuclear Module Resolution Fix
    // Ensures internal dependencies like undici are not bundled into server chunks
    config.resolve.alias = {
      ...config.resolve.alias,
      "undici": false,
    };

    if (isServer) {
      config.externals = [
        ...(config.externals || []),
        'genkit',
        '@genkit-ai/ai',
        '@genkit-ai/core',
        '@genkit-ai/flow',
        '@genkit-ai/google-genai',
        '@genkit-ai/dotprompt',
        '@genkit-ai/util',
        '@google/generative-ai',
        'wav',
        'undici',
        'node-fetch'
      ];
    }

    return config;
  },
};

module.exports = withPWA(nextConfig);
