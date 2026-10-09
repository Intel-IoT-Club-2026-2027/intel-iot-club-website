import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Turbopack with Tailwind v4 */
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
