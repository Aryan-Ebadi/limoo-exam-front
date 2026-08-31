import type { NextConfig } from "next";
import { panelRoutes } from "./src/lib/routes";

const apiBaseUrl = process.env.API_BASE_URL?.replace(/\/$/, "") || "";

const nextConfig: NextConfig = {
  output: "standalone",

  // Nginx جلوی سرویس، فشرده‌سازی را انجام می‌دهد؛ تکرارش در Node فقط CPU مصرف می‌کند
  compress: false,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,

  async redirects() {
    return [
      {
        source: "/",
        destination: panelRoutes.root,
        permanent: false,
      },
    ];
  },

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

  async headers() {
    return [
      {
        // دارایی‌های hash‌دار Next تغییرناپذیرند و باید تا حد ممکن کش شوند
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // پاسخ APIهای دانش‌آموز به‌هیچ‌وجه نباید کش شود
        source: "/api/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
        ],
      },
    ];
  },
};

export default nextConfig;
