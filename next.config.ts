import type { NextConfig } from 'next';

/**
 * Next.js configuration.
 * - Images come from Riot's CDNs (Data Dragon, CommunityDragon). We use plain <img> tags,
 *   so no image domains need to be configured here.
 * - Tailwind CSS v4 is compiled by the Turbopack loader below (no postcss config needed).
 */
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
