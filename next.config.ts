import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep @zharp/node external so OpenTelemetry auto-instrumentation loads cleanly on Node.js runtime.
  serverExternalPackages: ["@zharp/node", "forwarded-parse"],
  // Ensure dynamic OpenTelemetry transitive deps are included in Vercel serverless traces.
  outputFileTracingIncludes: {
    "/**": [
      "./node_modules/forwarded-parse/**/*",
      "./node_modules/@opentelemetry/winston-transport/**/*",
      "./node_modules/winston-transport/**/*",
    ],
  },
};

export default nextConfig;
