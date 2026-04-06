// @ts-nocheck
/** @type {import('next').NextConfig} */
const createNextIntlPlugin = require('next-intl/plugin');
const withNextIntl = createNextIntlPlugin();

const withPWA = require('next-pwa')({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  skipWaiting: true
});

const nextConfig = {
  reactStrictMode: true,
  typescript: { 
    ignoreBuildErrors: true 
  }, 
  eslint: { 
    ignoreDuringBuilds: true 
  },
  experimental: {
    // [SCR-014]: الدرع النووي - عزل حزم السيرفر لمنع انفجار الـ vendor-chunks
    serverComponentsExternalPackages: [
      'firebase-admin',
      'genkit',
      '@genkit-ai/ai',
      '@genkit-ai/core',
      '@genkit-ai/flow',
      '@genkit-ai/dotprompt',
      '@genkit-ai/google-genai',
      'require-in-the-middle', 
      'import-in-the-middle'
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
      // [SCR-014]: منع تسرب ملفات السيرفر إلى المتصفح والتي تسبب انهيار الـ runtime
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        dns: false,
        child_process: false,
        perf_hooks: false,
        async_hooks: false,
        'require-in-the-middle': false,
        'import-in-the-middle': false,
      };
    }
    return config;
  },
};

module.exports = withNextIntl(withPWA(nextConfig));
