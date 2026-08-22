import axios from "axios";
import { NextRequest, NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

export async function GET(request: NextRequest) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured", topics: [] },
      { status: 500 },
    );
  }

  try {
    const chapterUUID = request.nextUrl.searchParams.get("chapterUUID");
    const stepUUID = request.nextUrl.searchParams.get("stepUUID");
    const params: Record<string, string> = {};

    if (chapterUUID) params.chapterUUID = chapterUUID;
    if (stepUUID) params.stepUUID = stepUUID;

    const response = await axios.get(`${upstreamBaseUrl}/exam-panel/topics`, {
      params: Object.keys(params).length > 0 ? params : undefined,
      timeout: 15000,
    });

    return NextResponse.json(response.data, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Failed to fetch topics", topics: [] },
      { status: 502 },
    );
  }
}
