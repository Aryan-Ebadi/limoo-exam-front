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

  try {
    const cookie = request.headers.get("cookie") || "";
    const params = Object.fromEntries(request.nextUrl.searchParams.entries());
    const response = await axios.get(`${upstreamBaseUrl}/exam-panel/questions`, { params: Object.keys(params).length > 0 ? params : undefined, timeout: 15000, headers: cookie ? { cookie } : undefined });

    return NextResponse.json(response.data, { status: 200 });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return NextResponse.json(
        error.response.data ?? { message: "Upstream error", questions: [] },
        { status: error.response.status },
      );
    }
    return NextResponse.json(
      { message: "Failed to fetch questions", questions: [] },
      { status: 502 },
    );
  }
}
