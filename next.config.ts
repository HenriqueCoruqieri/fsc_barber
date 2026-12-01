import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        hostname: "utfs.io",
      },
    ],
  },
  logging: {
    serverFunctions: false,
    incomingRequests: {
      ignore: [/[?&]token=/],
    },
  },
};

export default nextConfig;
