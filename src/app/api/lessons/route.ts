import axios from "axios";
import { NextRequest, NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

export async function GET(request: NextRequest) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured", lessons: [] },
      { status: 500 },
    );
  }

  try {
    const cookie = request.headers.get("cookie") || "";
    const stepUUID = request.nextUrl.searchParams.get("stepUUID");
    const studyFieldUUID = request.nextUrl.searchParams.get("studyFieldUUID");
    const params: Record<string, string> = {};

    if (stepUUID) params.stepUUID = stepUUID;
    if (studyFieldUUID) params.studyFieldUUID = studyFieldUUID;

    const response = await axios.get(`${upstreamBaseUrl}/exam-panel/lessons`, { params: Object.keys(params).length > 0 ? params : undefined, timeout: 15000, headers: cookie ? { cookie } : undefined });

    return NextResponse.json(response.data, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Failed to fetch lessons", lessons: [] },
      { status: 502 },
    );
  }
}
