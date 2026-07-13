import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    // Server Actions body limit — document text/uploads can be sizeable.
    serverActions: { bodySizeLimit: "8mb" },
  },
};

export default nextConfig;
