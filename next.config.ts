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
    // [PROTOCOL 16]: عزل نووي شامل للمكتبات الثقيلة لمنع انفجار الـ vendor-chunks
    // تم إضافة كافة الحزم المتمردة التي تسبب أخطاء التحميل
    serverComponentsExternalPackages: [
      'firebase-admin',
      'genkit',
      '@genkit-ai/ai',
      '@genkit-ai/core',
      '@genkit-ai/flow',
      '@genkit-ai/dotprompt',
      '@genkit-ai/google-genai',
      'require-in-the-middle', 
      'import-in-the-middle',
      'jose',
      'opentelemetry',
      '@grpc/grpc-js',
      'google-auth-library',
      'undici',
      'node-fetch',
      '@google-cloud/firestore',
      '@google-cloud/storage'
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
    // [SC-527]: تحصين السيرفر ومنع تجميع مكتبات Node في شريان العميل
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        dns: false,
        child_process: false,
        perf_hooks: false,
        async_hooks: false,
      };
    }
    return config;
  },
};

module.exports = withNextIntl(withPWA(nextConfig));
