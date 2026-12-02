import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  env: {
    NEXT_PUBLIC_ADS_ENABLED: process.env.ADS_ENABLED ?? "false",
    NEXT_PUBLIC_ADS_REQUIRE_CONSENT: process.env.ADS_REQUIRE_CONSENT ?? "true",
  },
};

export default nextConfig;