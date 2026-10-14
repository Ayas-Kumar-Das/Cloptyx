import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [{
      // Each generated font URL includes the source font's content hash.
      source: "/fonts/optimized/:path*",
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    }];
  },
};

export default nextConfig;
