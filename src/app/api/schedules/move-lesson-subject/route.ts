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
    const fromScheduleUUID = readString(body?.fromScheduleUUID);
    const toScheduleUUID = readString(body?.toScheduleUUID);
    const lessonSubjectUUID = readString(body?.lessonSubjectUUID);
    const toIndex =
      body?.toIndex === undefined || body?.toIndex === null
        ? undefined
        : Number(body.toIndex);

    if (!examUUID || !fromScheduleUUID || !toScheduleUUID || !lessonSubjectUUID) {
      return NextResponse.json(
        { message: "شناسه آزمون، دفترچه مبدأ/مقصد و عنوان درسی الزامی است" },
        { status: 400 },
      );
    }

    const payload: Record<string, unknown> = {
      examUUID,
      fromScheduleUUID,
      toScheduleUUID,
      lessonSubjectUUID,
    };
    if (toIndex !== undefined && Number.isFinite(toIndex)) {
      payload.toIndex = toIndex;
    }

    const response = await axios.post(
      `${upstreamBaseUrl}/exam-panel/move-schedule-lesson-subject`,
      payload,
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
      { message: "Failed to move lesson subject between schedules" },
      { status: 502 },
    );
  }
}
