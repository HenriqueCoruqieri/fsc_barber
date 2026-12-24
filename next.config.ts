import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";
import { ALLOWED_IMAGE_HOSTS } from "./app/_constants/images";

const localNetworkAddresses = Object.values(networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .filter(({ family, internal }) => family === "IPv4" && !internal)
  .map(({ address }) => address);

const nextConfig: NextConfig = {
  allowedDevOrigins: localNetworkAddresses,
  images: {
    remotePatterns: ALLOWED_IMAGE_HOSTS.map((hostname) => ({
      protocol: "https" as const,
      hostname,
    })),
  },
  logging: {
    serverFunctions: false,
    incomingRequests: {
      ignore: [/[?&]token=/],
    },
  },
};

export default nextConfig;
