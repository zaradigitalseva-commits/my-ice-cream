import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  poweredByHeader: false,
  eslint: { ignoreDuringBuilds: true },
  experimental: { externalDir: true }
};
export default nextConfig;
