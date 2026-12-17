const { withBattleUi } = require('@battlewithbytes/ui/next-config');

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath: process.env.NODE_ENV === 'production' ? '/tools/battlemagic' : '',
  assetPrefix: process.env.NODE_ENV === 'production' ? '/tools/battlemagic' : '',
  reactStrictMode: false,
  images: {
    unoptimized: true, // Required for static export compatibility
  },
  transpilePackages: [
    '@battlewithbytes/battlemagic-core',
    '@battlewithbytes/battlemagic-analyzer',
    'battlemagic-analyzer'
  ],
  webpack: (config, { isServer }) => {
    // WASM support - enable for both client and server
    config.experiments = {
      ...config.experiments,
      asyncWebAssembly: true,
      syncWebAssembly: true,
      layers: true,
    };

    // The core's web-target loader carries a default
    // `new URL('…_bg.wasm', import.meta.url)`. The app always passes its own
    // URL (public/wasm, see scripts/copy-wasm.js), so stop webpack from
    // following that reference and trying to compile the binary.
    config.module.rules.push({
      test: /battlemagic_core\.js$/,
      parser: { url: false },
    });

    // Handle .wasm files
    config.module.rules.push({
      test: /\.wasm$/,
      type: 'webassembly/async',
    });

    if (!isServer) {
      // Ignore Node.js-specific modules when bundling for the browser
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
      };

      // Ensure WASM files are properly output for client
      config.output.webassemblyModuleFilename = 'static/wasm/[modulehash].wasm';
    }

    // Prevent WASM from being processed as asset
    config.module.rules.forEach(rule => {
      (rule.oneOf || []).forEach(oneOf => {
        if (oneOf.type === 'asset/resource') {
          oneOf.exclude = [
            ...(Array.isArray(oneOf.exclude) ? oneOf.exclude : [oneOf.exclude].filter(Boolean)),
            /\.wasm$/
          ];
        }
      });
    });

    return config;
  },
};

module.exports = withBattleUi(nextConfig);
