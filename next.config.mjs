// next.config.mjs
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,

  // Pin production builds to the migrated API, including hosted build variables.
  ...(process.env.NODE_ENV === "production"
    ? {
        env: {
          // Cloudflare's public widget identifier for the two verified Gyonex hosts.
          NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "0x4AAAAAAHFaHlPTOoK11p7i",
          NEXT_PUBLIC_API_URL: "https://gyonex-api-4cd48039d86f.herokuapp.com/api/v1",
          NEXT_PUBLIC_API_BASE: "https://gyonex-api-4cd48039d86f.herokuapp.com",
        },
      }
    : {}),

  // ── keep your Sass & rewrites ──────────────────────────────
  sassOptions: {
    additionalData: `$var: red;`,
  },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination:
          "https://gyonex-api-4cd48039d86f.herokuapp.com/api/v1/:path*",
      },
    ];
  },

  // ── enable SVGR so .svg can be imported as React components ─
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/i,
      issuer: /\.[jt]sx?$/,
      use: [
        {
          loader: "@svgr/webpack",
          options: {
            icon: true,
            svgo: true,
            svgoConfig: {
              plugins: [
                // remove hard-coded fill/stroke so color can be controlled via CSS currentColor
                { name: "removeAttrs", params: { attrs: "(fill|stroke)" } },
              ],
            },
          },
        },
      ],
    });
    return config;
  },
};

export default nextConfig;
