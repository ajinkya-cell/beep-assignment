import type { NextConfig } from "next";

// The browser only ever talks to this app; /api/* is forwarded to the FastAPI service.
// Locally that's uvicorn on :8000; on Vercel set API_URL to the deployed API.
const API_URL = (process.env.API_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${API_URL}/:path*` },
      // FastAPI's /docs page loads its schema from an absolute /openapi.json
      { source: "/openapi.json", destination: `${API_URL}/openapi.json` },
    ];
  },
};

export default nextConfig;
