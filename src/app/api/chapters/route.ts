import axios from "axios";
import { NextRequest, NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

export async function GET(request: NextRequest) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured", chapters: [] },
      { status: 500 },
    );
  }

  try {
    const cookie = request.headers.get("cookie") || "";
    const stepUUID = request.nextUrl.searchParams.get("stepUUID");
    const response = await axios.get(`${upstreamBaseUrl}/exam-panel/chapters`, {
      params: stepUUID ? { stepUUID } : undefined,
      timeout: 15000,
      headers: cookie ? { cookie } : undefined,
    });

    return NextResponse.json(response.data, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Failed to fetch chapters", chapters: [] },
      { status: 502 },
    );
  }
}
