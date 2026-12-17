const { withBattleUi } = require('@battlewithbytes/ui/next-config');

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath: process.env.NODE_ENV === 'production' ? '/tools/ucan' : '',
  assetPrefix: process.env.NODE_ENV === 'production' ? '/tools/ucan' : '',
  reactStrictMode: true,
  images: {
    unoptimized: true, // Required for static export compatibility
  },
};

module.exports = withBattleUi(nextConfig);
