import type { Instrumentation } from "next";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.ZHARP_KEY) {
    const { Zharp } = await import("@zharp/node");
    Zharp.init({
      key: process.env.ZHARP_KEY,
      service: process.env.ZHARP_SERVICE || "pulsepay-api",
      environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "production",
      release: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7),
      logs: true,
      captureBodies: "errors",
    });
  }
}

export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context
) => {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.ZHARP_KEY) {
    const { Zharp } = await import("@zharp/node");
    await Zharp.onRequestError(err, request, context);
    await Zharp.flush();
  }
};
