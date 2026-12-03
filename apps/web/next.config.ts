import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // The browser talks to the API through this site (/backend/*), so staff
  // login cookies stay first-party and no CORS is needed.
  async rewrites() {
    return [{ source: "/backend/:path*", destination: `${process.env.API_URL ?? "http://localhost:4000"}/:path*` }];
  },
  async redirects() {
    return [{ source: "/cancellation", destination: "/refund-policy", permanent: true }];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
