import type { NextConfig } from "next";

const apiBaseUrl = process.env.API_BASE_URL?.replace(/\/$/, "") || "";

const nextConfig: NextConfig = {
  output: "standalone",
  async rewrites() {
    if (!apiBaseUrl) return [];
    // تصاویر آپلودشده روی بک‌اند با مسیر /media سرو می‌شوند
    return [
      {
        source: "/media/:path*",
        destination: `${apiBaseUrl}/media/:path*`,
      },
    ];
  },
};

export default nextConfig;
