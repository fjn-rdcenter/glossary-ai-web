import { fileURLToPath } from "url"
import path from "path"
import createNextIntlPlugin from 'next-intl/plugin';

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const withNextIntl = createNextIntlPlugin(
  './i18n/request.ts' 
);
// Empty, or a prefix such as "/app". Next.js rejects "/".
const basePath = "";

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",

  turbopack: {
    root: path.resolve(process.cwd()),
  },
  basePath,
  async redirects() {
    return [
      // The app used to be served under /new. Old links keep their page: /new/vi/login/ -> /vi/login/.
      // Temporary (307): browsers remember a permanent redirect, which would be hard to take back.
      // Needs its own rule: with nothing after /new, '/:path*' would give an empty Location.
      {
        source: '/new',
        destination: '/',
        permanent: false,
      },
      {
        source: '/new/:path+',
        destination: '/:path+',
        permanent: false,
      },
    ]
  },
  env: {
    API_BASE_URL: process.env.API_BASE_URL,
    NEXT_PUBLIC_BASE_PATH: basePath,
  },  
  webpack(config) {
    const fileLoaderRule = config.module.rules.find((rule) =>
      rule.test?.test?.('.svg'),
    )

    if (fileLoaderRule) {
      config.module.rules.push(
        // Reapply the existing rule, but only for svg imports ending in ?url
        {
          ...fileLoaderRule,
          test: /\.svg$/i,
          resourceQuery: /url/, // *.svg?url
        },
        // Convert all other *.svg imports to React components
        {
          test: /\.svg$/i,
          issuer: fileLoaderRule.issuer,
          resourceQuery: { not: [...(fileLoaderRule.resourceQuery?.not || []), /url/] }, // exclude if *.svg?url
          use: ['@svgr/webpack'],
        },
      )

      fileLoaderRule.exclude = /\.svg$/i
    }

    return config
  },
  // assetPrefix: "/v2/",
  reactStrictMode: true,
  trailingSlash: true,
  devIndicators: false
}

export default withNextIntl(nextConfig)
