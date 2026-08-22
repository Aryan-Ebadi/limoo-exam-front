import axios from "axios";
import { NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

export async function POST(request: Request) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured" },
      { status: 500 },
    );
  }

  try {
    const body = await request.json();
    const examUUID =
      typeof body?.examUUID === "string" ? body.examUUID.trim() : "";

    if (!examUUID) {
      return NextResponse.json(
        { message: "شناسه آزمون الزامی است" },
        { status: 400 },
      );
    }

    const cookie = request.headers.get("cookie") || "";
    const response = await axios.post(
      `${upstreamBaseUrl}/exam-panel/generate-sample-questions`,
      { examUUID },
      {
        timeout: 120000,
        headers: cookie ? { cookie } : undefined,
      },
    );

    return NextResponse.json(response.data, { status: response.status });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return NextResponse.json(
        error.response.data ?? { message: "خطای سرویس اصلی" },
        { status: error.response.status },
      );
    }

    return NextResponse.json(
      { message: "تولید سوالات آزمایشی ناموفق بود" },
      { status: 502 },
    );
  }
}
