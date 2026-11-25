import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep @zharp/node external so OpenTelemetry auto-instrumentation loads cleanly on Node.js runtime.
  serverExternalPackages: ["@zharp/node"],
};

export default nextConfig;
