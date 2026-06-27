import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "*.reddit.com" },
      { protocol: "https", hostname: "*.redd.it" },
    ],
  },
};

export default nextConfig;
