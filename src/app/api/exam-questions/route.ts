import axios from "axios";
import { NextRequest, NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

export async function GET(request: NextRequest) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured", questions: [] },
      { status: 500 },
    );
  }

  const examUUID = request.nextUrl.searchParams.get("examUUID")?.trim();
  const scheduleUUID = request.nextUrl.searchParams.get("scheduleUUID")?.trim();

  if (!examUUID) {
    return NextResponse.json(
      { message: "شناسه آزمون الزامی است", questions: [] },
      { status: 400 },
    );
  }

  try {
    const cookie = request.headers.get("cookie") || "";
    const response = await axios.get(`${upstreamBaseUrl}/exam-panel/exam-questions`, {
      params: scheduleUUID ? { examUUID, scheduleUUID } : { examUUID },
      timeout: 15000,
      headers: cookie ? { cookie } : undefined,
    });

    return NextResponse.json(response.data, { status: response.status });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return NextResponse.json(
        error.response.data ?? { message: "Upstream error", questions: [] },
        { status: error.response.status },
      );
    }

    return NextResponse.json(
      { message: "Failed to fetch exam questions", questions: [] },
      { status: 502 },
    );
  }
}
