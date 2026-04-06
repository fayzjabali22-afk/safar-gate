/** @type {import('next').NextConfig} */
const createNextIntlPlugin = require('next-intl/plugin');
const withNextIntl = createNextIntlPlugin();

const withPWA = require('next-pwa')({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  skipWaiting: true,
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
    // [RECOVERY-005]: العزل النووي الشامل لحماية المعاينة من خطأ 1682.js
    // حظر حزم السيرفر من دخول حزم العميل (Chunks) نهائياً
    serverComponentsExternalPackages: [
      'firebase-admin',
      'genkit',
      '@genkit-ai/google-genai',
      '@genkit-ai/ai',
      '@genkit-ai/core',
      '@genkit-ai/flow',
      '@genkit-ai/dotprompt',
      'require-in-the-middle',
      'import-in-the-middle',
      '@opentelemetry/api',
      '@opentelemetry/sdk-node',
      '@opentelemetry/resources',
      '@opentelemetry/semantic-conventions',
      '@opentelemetry/sdk-trace-base',
      '@opentelemetry/sdk-trace-node',
      '@opentelemetry/instrumentation',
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
      // [SCR-014]: الدرع النووي - إبادة خطأ vendor-chunks و page.js failure
      // منع تسرب ملفات السيرفر إلى المتصفح والتي تسبب انهيار الـ runtime
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        dns: false,
        child_process: false,
        'require-in-the-middle': false,
        'import-in-the-middle': false,
      };
    }
    return config;
  },
};

module.exports = withNextIntl(withPWA(nextConfig));
