import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Silence the Turbopack/webpack mismatch check.
  // The canvas alias is only needed for SSR; all PDF components
  // are loaded client-side only (ssr: false), so we don't need it.
  turbopack: {},
};

export default nextConfig;
