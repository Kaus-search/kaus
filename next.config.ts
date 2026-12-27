import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root so the build ignores any stray lockfile in a parent
  // directory rather than guessing which one belongs to this project.
  turbopack: {
    root: path.resolve(__dirname),
  },
  // The last chapter's address changed with the project's name. Keep old links alive.
  async redirects() {
    return [{ source: "/ch/kaus-to-opensearch", destination: "/ch/book-to-opensearch", permanent: true }];
  },
};

export default nextConfig;
