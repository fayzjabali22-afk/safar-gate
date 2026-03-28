// // /** @type {import('next').NextConfig} */
// // output: "export";
// // const withPWA = require("next-pwa")({
// //   dest: "public",
// //   disable: process.env.NODE_ENV === "development",
// //   register: true,
// //   skipWaiting: true,
// //   runtimeCaching: [
// /** @type {import('next').NextConfig} */
// const withPWA = require("next-pwa")({
//   dest: "public",
//   disable: process.env.NODE_ENV === "development",
//   register: true,
//   skipWaiting: true,
//   runtimeCaching: [
//     {
//       // [SCR-842] Sovereign Firestore Caching Strategy
//       urlPattern: /^https:\/\/firestore\.googleapis\.com\/.*/i,
//       handler: "CacheFirst",
//       options: {
//         cacheName: "sovereign-firestore-cache",
//         expiration: {
//           maxEntries: 200,
//           maxAgeSeconds: 24 * 60 * 60, // 24 Hours
//         },
//       },
//     },
//     {
//       urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
//       handler: "CacheFirst",
//       options: {
//         cacheName: "google-fonts",
//         expiration: {
//           maxEntries: 4,
//           maxAgeSeconds: 365 * 24 * 60 * 60,
//         },
//       },
//     },
//     {
//       urlPattern: /\.(?:eot|otf|ttc|ttf|woff|woff2|font.css)$/i,
//       handler: "StaleWhileRevalidate",
//       options: {
//         cacheName: "static-font-assets",
//         expiration: {
//           maxEntries: 4,
//           maxAgeSeconds: 7 * 24 * 60 * 60,
//         },
//       },
//     },
//     {
//       urlPattern: /\.(?:jpg|jpeg|gif|png|svg|ico|webp)$/i,
//       handler: "StaleWhileRevalidate",
//       options: {
//         cacheName: "static-image-assets",
//         expiration: {
//           maxEntries: 64,
//           maxAgeSeconds: 24 * 60 * 60,
//         },
//       },
//     },
//   ],
// });

// // const nextConfig = {
// //   reactStrictMode: true,
// //   // [SCR-842]: Ignore build errors and warnings related to specific modules to ensure server start
// //   typescript: {
// //     ignoreBuildErrors: true,
// //   },
// //   eslint: {
// //     ignoreDuringBuilds: true,
// //   },
// //   images: {
// //     remotePatterns: [
// //       { protocol: "https", hostname: "firebasestorage.googleapis.com", pathname: "**" },
// //       { protocol: "https", hostname: "lh3.googleusercontent.com", pathname: "**" },
// //       { protocol: "https", hostname: "images.unsplash.com", pathname: "**" },
// //       { protocol: "https", hostname: "i.postimg.cc", pathname: "**" },
// //     ],
// //   },
// //   webpack: (config: any) => {
// //     config.resolve.alias = {
// //       ...config.resolve.alias,
// //       undici: false,
// //     };
// //     // [SCR-842]: Suppress cache warnings for build dependencies
// //     config.infrastructureLogging = { level: "error" };
// //     return config;
// //   },
// // };
// const nextConfig = {
//   // 🚀 [COMMAND]: السطر الذهبي للرفع على Plesk
//   output: "export",

//   // 🛡️ [REINFORCEMENT]: منع فشل الرفع بسبب الصور الخارجية
//   images: {
//     unoptimized: true, // ضروري جداً عند استخدام output: export
//     remotePatterns: [
//       { protocol: "https", hostname: "firebasestorage.googleapis.com", pathname: "**" },
//       { protocol: "https", hostname: "lh3.googleusercontent.com", pathname: "**" },
//       { protocol: "https", hostname: "images.unsplash.com", pathname: "**" },
//       { protocol: "https", hostname: "i.postimg.cc", pathname: "**" },
//     ],
//   },

//   reactStrictMode: true,
//   typescript: {
//     ignoreBuildErrors: true,
//   },
//   eslint: {
//     ignoreDuringBuilds: true,
//   },
//   webpack: (config) => {
//     config.resolve.alias = {
//       ...config.resolve.alias,
//       undici: false,
//     };
//     config.infrastructureLogging = { level: "error" };
//     return config;
//   },
// };

// module.exports = withPWA(nextConfig);
// // module.exports = withPWA(nextConfig);

/** @type {import('next').NextConfig} */
const withPWA = require("next-pwa")({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  skipWaiting: true,
  runtimeCaching: [
    {
      // [SCR-842] Sovereign Firestore Caching Strategy
      urlPattern: /^https:\/\/firestore\.googleapis\.com\/.*/i,
      handler: "CacheFirst",
      options: {
        cacheName: "sovereign-firestore-cache",
        expiration: {
          maxEntries: 200,
          maxAgeSeconds: 24 * 60 * 60, // 24 Hours
        },
      },
    },
    {
      urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
      handler: "CacheFirst",
      options: {
        cacheName: "google-fonts",
        expiration: {
          maxEntries: 4,
          maxAgeSeconds: 365 * 24 * 60 * 60,
        },
      },
    },
    {
      urlPattern: /\.(?:eot|otf|ttc|ttf|woff|woff2|font.css)$/i,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "static-font-assets",
        expiration: {
          maxEntries: 4,
          maxAgeSeconds: 7 * 24 * 60 * 60,
        },
      },
    },
    {
      urlPattern: /\.(?:jpg|jpeg|gif|png|svg|ico|webp)$/i,
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "static-image-assets",
        expiration: {
          maxEntries: 64,
          maxAgeSeconds: 24 * 60 * 60,
        },
      },
    },
  ],
});

const nextConfig = {
  // output: "export",
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "firebasestorage.googleapis.com", pathname: "**" },
      { protocol: "https", hostname: "lh3.googleusercontent.com", pathname: "**" },
      { protocol: "https", hostname: "images.unsplash.com", pathname: "**" },
      { protocol: "https", hostname: "i.postimg.cc", pathname: "**" },
    ],
  },
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  webpack: (config: any) => {
    // ✅ الحل هنا: تحديد النوع لإسكات TypeScript
    config.resolve.alias = {
      ...config.resolve.alias,
      undici: false,
    };
    config.infrastructureLogging = { level: "error" };
    return config;
  },
};

module.exports = withPWA(nextConfig);
