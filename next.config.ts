/** @type {import('next').NextConfig} */
const withPWA = require('next-pwa')({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development', // Protocol 13: Disable in Dev for developer speed
  register: true,
  skipWaiting: true,
});

const nextConfig = {
  reactStrictMode: true,
  images: {
    // SSRF Protection: STRICT WHITELIST
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com', // Official Storage
        pathname: '**',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com', // Google Auth Avatars
        pathname: '**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com', // System UI Assets
        pathname: '**',
      }
    ],
  },
  webpack: (config: any) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "undici": false,
    };
    return config;
  },
};

module.exports = withPWA(nextConfig);
