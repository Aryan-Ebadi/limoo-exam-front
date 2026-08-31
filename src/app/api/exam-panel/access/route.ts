import { NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL?.replace(/\/$/, "");

/** پروکسی بررسی دسترسی پنل آزمون برای کلاینت */
export async function GET(request: Request) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured", allowed: false },
      { status: 500 },
    );
  }

  try {
    const cookie = request.headers.get("cookie") || "";
    const response = await fetch(`${upstreamBaseUrl}/exam-panel/access`, {
      method: "GET",
      headers: cookie ? { cookie } : undefined,
      cache: "no-store",
    });

    const data = await response.json().catch(() => ({
      allowed: false,
      message: "پاسخ نامعتبر از سرور",
    }));

    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: "بررسی دسترسی پنل آزمون ناموفق بود", allowed: false },
      { status: 502 },
    );
  }
}
