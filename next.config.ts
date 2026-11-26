import type { NextConfig } from "next";
import { withZharp } from "@zharp/nextjs";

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

export default withZharp(nextConfig, {
  release: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7),
  deleteSourcemapsAfterUpload: false,
});
