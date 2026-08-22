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
      (typeof body?.examUUID === "string" && body.examUUID.trim()) ||
      (typeof body?.uuid === "string" && body.uuid.trim()) ||
      "";

    if (!examUUID) {
      return NextResponse.json(
        { message: "شناسه آزمون الزامی است" },
        { status: 400 },
      );
    }

    const cookie = request.headers.get("cookie") || "";

    const response = await axios.post(
      `${upstreamBaseUrl}/exam-panel/compute-taraz-preview`,
      { examUUID },
      {
        timeout: 120000,
        headers: cookie ? { cookie } : undefined,
        validateStatus: () => true,
      },
    );

    return NextResponse.json(response.data, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: "محاسبه تراز ناموفق بود" },
      { status: 502 },
    );
  }
}
