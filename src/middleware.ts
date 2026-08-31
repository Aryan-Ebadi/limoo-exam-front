import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { panelRoutes } from "@/lib/routes";
import {
  getPanelHomeUrlExamAccessDenied,
  getPanelLoginUrl,
} from "@/lib/exam/authRedirects";

/**
 * گیت ورود به پنل مدیریت آزمون.
 * فقط نقش‌های examAdmin / admin / superAdmin از بک‌اند تأیید می‌شوند.
 * مسیرهای دانش‌آموزی `/exam/[uuid]` اینجا بررسی نمی‌شوند.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname !== panelRoutes.root &&
    !pathname.startsWith(`${panelRoutes.root}/`)
  ) {
    return NextResponse.next();
  }

  const deniedUrl = getPanelHomeUrlExamAccessDenied();
  const upstream = process.env.API_BASE_URL?.replace(/\/$/, "");
  if (!upstream) {
    return NextResponse.redirect(deniedUrl);
  }

  const cookie = request.headers.get("cookie") || "";

  try {
    const response = await fetch(`${upstream}/exam-panel/access`, {
      method: "GET",
      headers: cookie ? { cookie } : {},
      cache: "no-store",
    });

    if (response.ok) {
      return NextResponse.next();
    }

    if (response.status === 401) {
      const loginUrl = getPanelLoginUrl();
      const separator = loginUrl.includes("?") ? "&" : "?";
      return NextResponse.redirect(
        `${loginUrl}${separator}r=${encodeURIComponent(request.nextUrl.href)}`,
      );
    }

    return NextResponse.redirect(deniedUrl);
  } catch {
    return NextResponse.redirect(deniedUrl);
  }
}

export const config = {
  matcher: ["/examdashboard", "/examdashboard/:path*"],
};
