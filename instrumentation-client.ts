import { Zharp } from "@zharp/browser";

const browserKey = process.env.NEXT_PUBLIC_ZHARP_KEY;

if (typeof window !== "undefined" && browserKey) {
  Zharp.init({
    key: browserKey,
    service: process.env.NEXT_PUBLIC_ZHARP_SERVICE || "pulsepay-web",
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV || process.env.NODE_ENV || "production",
    release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.slice(0, 7),
    sampleRate: 1.0,
    replay: {
      sampleRate: 0.25,
      onErrorSampleRate: 1.0,
    },
    captureConsole: ["warn", "error"],
    captureBodies: "errors",
  });
}
