import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep this checkout independent of any parent workspace.
  outputFileTracingRoot: __dirname,
  /* Turbopack with Tailwind v4 */
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
