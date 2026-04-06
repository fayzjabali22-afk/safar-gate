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
    // [PROTOCOL 20]: تحصين النخاع - عزل الحزم الثقيلة لمنع انفجار الـ Chunks
    // [SCR-988]: إضافة gRPC و google-auth لضمان استقرار السيرفر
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
      'google-auth-library'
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
    // [SC-527]: تحسين معالجة الملفات لضمان استقرار الـ vendor-chunks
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
