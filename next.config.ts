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

/**
 * [SCR-2026-FUSION-ULTIMATE-V36]: THE DIAMOND STABILITY SEAL
 * [FIX]: Eradicating TypeError: Cannot read properties of undefined (reading 'call')
 * [STABILITY]: Enforcing deterministic module IDs and fresh Build ID.
 */
const nextConfig = {
  reactStrictMode: true,
  
  // [PROTOCOL 88]: Fresh Build ID to force absolute cache purge and chunk alignment
  generateBuildId: async () => {
    return 'safar-gate-ultimate-seal-v36-diamond-resilience';
  },

  typescript: { 
    ignoreBuildErrors: true 
  }, 
  eslint: { 
    ignoreDuringBuilds: true 
  },

  // [PROTOCOL 16]: Transpile sensitive packages known to cause chunk schisms
  transpilePackages: [
    'framer-motion',
    'recharts',
    'lucide-react',
    'date-fns',
    'react-phone-number-input'
  ],

  // [PROTOCOL 30]: Strict isolation of server modules
  serverExternalPackages: [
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
    'grpc',
    '@grpc/grpc-js',
    '@grpc/proto-loader',
    'google-auth-library',
    'undici',
    'node-fetch',
    '@google-cloud/firestore',
    '@google-cloud/storage',
    'protobufjs',
    'encoding',
    'gaxios',
    'gcp-metadata',
    'wav'
  ],

  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'firebasestorage.googleapis.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'i.postimg.cc' },
      { protocol: 'https', hostname: 'picsum.photos' }
    ],
  },

  webpack: (config, { isServer }) => {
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
        punycode: false,
      };
    }
    
    // [PROTOCOL 16]: Hardening the runtime against 'call' undefined errors
    // Enforcing deterministic IDs for chunks stability
    config.optimization.moduleIds = 'deterministic';
    
    return config;
  },
};

module.exports = withPWA(withNextIntl(nextConfig));
