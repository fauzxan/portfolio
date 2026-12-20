import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Lets a build check write elsewhere (NEXT_DIST_DIR=.next-check) without
  // touching the running dev server's output.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
