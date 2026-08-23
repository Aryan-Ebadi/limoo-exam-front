import axios from "axios";
import { NextRequest, NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

export async function GET(request: NextRequest) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured", schedules: [] },
      { status: 500 },
    );
  }

  const examUUID = request.nextUrl.searchParams.get("examUUID")?.trim();
  if (!examUUID) {
    return NextResponse.json(
      { message: "شناسه آزمون الزامی است", schedules: [] },
      { status: 400 },
    );
  }

  try {
    const cookie = request.headers.get("cookie") || "";
    const response = await axios.get(`${upstreamBaseUrl}/exam-panel/schedules`, {
      params: { examUUID },
      timeout: 15000,
      headers: cookie ? { cookie } : undefined,
    });

    return NextResponse.json(response.data, { status: 200 });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return NextResponse.json(
        error.response.data ?? { message: "Upstream error", schedules: [] },
        { status: error.response.status },
      );
    }

    return NextResponse.json(
      { message: "Failed to fetch schedules", schedules: [] },
      { status: 502 },
    );
  }
}
