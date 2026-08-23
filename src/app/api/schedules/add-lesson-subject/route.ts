import axios from "axios";
import { NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured" },
      { status: 500 },
    );
  }

  try {
    const cookie = request.headers.get("cookie") || "";
    const body = await request.json();
    const examUUID = readString(body?.examUUID);
    const scheduleUUID = readString(body?.scheduleUUID);
    const lessonSubjectUUID = readString(body?.lessonSubjectUUID);

    if (!examUUID || !scheduleUUID || !lessonSubjectUUID) {
      return NextResponse.json(
        { message: "شناسه آزمون، دفترچه و عنوان درسی الزامی است" },
        { status: 400 },
      );
    }

    const response = await axios.post(
      `${upstreamBaseUrl}/exam-panel/add-schedule-lesson-subject`,
      { examUUID, scheduleUUID, lessonSubjectUUID },
      { timeout: 15000, headers: cookie ? { cookie } : undefined },
    );

    return NextResponse.json(response.data, { status: response.status });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return NextResponse.json(
        error.response.data ?? { message: "Upstream error" },
        { status: error.response.status },
      );
    }

    return NextResponse.json(
      { message: "Failed to add lesson subject to schedule" },
      { status: 502 },
    );
  }
}
