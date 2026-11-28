import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep this checkout independent of any parent workspace.
  outputFileTracingRoot: __dirname,
  experimental: {
    agentUpgrade: "security",
  },
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
      },
      {
        protocol: "https",
        hostname: "intel-iot-club.vercel.app",
      },
    ],
  },
  // Keep explicit webpack runs (including recovery tests) on the same Tailwind loader.
  webpack(config) {
    // Extend Next's existing CSS chains without replacing its CSS handling.
    type Rule = { oneOf?: Rule[]; use?: (string | { loader?: string })[] };
    function addTailwind(rules: Rule[]) {
      for (const rule of rules) {
        if (rule.oneOf) addTailwind(rule.oneOf);
        if (Array.isArray(rule.use) && rule.use.some(loader =>
          typeof loader === "object" && loader.loader?.includes("postcss-loader")
        )) rule.use.push({ loader: "@tailwindcss/turbopack" });
      }
    }
    addTailwind(config.module.rules);
    return config;
  },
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
