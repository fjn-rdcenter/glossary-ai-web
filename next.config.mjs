import { fileURLToPath } from "url"
import path from "path"
import createNextIntlPlugin from 'next-intl/plugin';

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const withNextIntl = createNextIntlPlugin(
  './i18n/request.ts' 
);
const basePath = "/new";
// Written into the bundle at build time, so the browser sees them too. GLOSSARYAI_WEBAPP_MEDIA_STORAGE is not here:
// the server reads it at run time.
const bundledEnvKeys = [
  "GLOSSARYAI_WEBAPP_API_BASE_URL",
  "GLOSSARYAI_WEBAPP_NEW_SITE_URL",
  "GLOSSARYAI_WEBAPP_REDIRECT_HOSTS",
  "GLOSSARYAI_WEBAPP_USE_LEGACY_EXTRACTION_MEDIA",
  "GLOSSARYAI_WEBAPP_MEDIA_BASE_URL",
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",

  turbopack: {
    root: path.resolve(process.cwd()),
  },
  basePath,
  // async redirects() {
  //   return [
  //     {
  //       source: '/new/:path*',
  //       destination: basePath,
  //       basePath: false,
  //       permanent: true,
  //     },
  //   ]
  // },
  env: {
    ...Object.fromEntries(bundledEnvKeys.map((key) => [key, process.env[key] ?? ""])),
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
