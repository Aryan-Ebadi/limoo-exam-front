import axios from "axios";
import { NextRequest, NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

export async function GET(request: NextRequest) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured", lessonSubjects: [] },
      { status: 500 },
    );
  }

  try {
    const cookie = request.headers.get("cookie") || "";
    const studyFieldUUID = request.nextUrl.searchParams.get("studyFieldUUID");
    const examUUID = request.nextUrl.searchParams.get("examUUID");
    const params: Record<string, string> = {};
    if (studyFieldUUID) params.studyFieldUUID = studyFieldUUID;
    if (examUUID) params.examUUID = examUUID;

    const response = await axios.get(
      `${upstreamBaseUrl}/exam-panel/lesson-subjects`,
      { params: Object.keys(params).length ? params : undefined, timeout: 15000, headers: cookie ? { cookie } : undefined },
    );

    return NextResponse.json(response.data, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Failed to fetch lesson subjects", lessonSubjects: [] },
      { status: 502 },
    );
  }
}
