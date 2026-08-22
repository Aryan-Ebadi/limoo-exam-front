import axios from "axios";
import { NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

type RouteContext = {
  params: Promise<{ uuid: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured" },
      { status: 500 },
    );
  }

  try {
    const { uuid } = await context.params;
    const cookie = request.headers.get("cookie") || "";

    const response = await axios.get(
      `${upstreamBaseUrl}/exam-panel/exams/${uuid}/participants`,
      {
        timeout: 20000,
        headers: cookie ? { cookie } : undefined,
        validateStatus: () => true,
      },
    );

    return NextResponse.json(response.data ?? {}, {
      status: response.status,
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
    });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return NextResponse.json(error.response.data ?? { message: "Upstream error" }, {
        status: error.response.status,
        headers: { "Cache-Control": "no-store" },
      });
    }
    return NextResponse.json(
      { message: "دریافت لیست شرکت‌کنندگان ناموفق بود." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
