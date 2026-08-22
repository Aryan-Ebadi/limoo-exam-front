import axios from "axios";
import { NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

type RouteContext = {
  params: Promise<{ uuid: string }>;
};

export async function PUT(request: Request, context: RouteContext) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured" },
      { status: 500 },
    );
  }

  try {
    const { uuid } = await context.params;
    const cookie = request.headers.get("cookie") || "";
    const body = await request.json().catch(() => ({}));

    const response = await axios.put(
      `${upstreamBaseUrl}/exam-api/exams/${uuid}/answers`,
      body,
      {
        timeout: 20000,
        headers: cookie ? { cookie } : undefined,
        validateStatus: () => true,
      },
    );

    return NextResponse.json(response.data ?? {}, { status: response.status });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return NextResponse.json(
        error.response.data ?? { message: "Upstream error" },
        { status: error.response.status },
      );
    }

    return NextResponse.json(
      { message: "ذخیره پاسخ‌ها ناموفق بود. لطفاً دوباره تلاش کنید." },
      { status: 502 },
    );
  }
}
