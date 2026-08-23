import axios from "axios";
import { NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function PUT(request: Request) {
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
    const lessonSubjectUUIDs = Array.isArray(body?.lessonSubjectUUIDs)
      ? body.lessonSubjectUUIDs.filter(
          (item: unknown) => typeof item === "string" && item.trim(),
        )
      : [];

    if (!examUUID || !scheduleUUID) {
      return NextResponse.json(
        { message: "شناسه آزمون و دفترچه الزامی است" },
        { status: 400 },
      );
    }

    const response = await axios.put(
      `${upstreamBaseUrl}/exam-panel/edit-schedule-lesson-subjects`,
      { examUUID, scheduleUUID, lessonSubjectUUIDs },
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
      { message: "Failed to update schedule lesson subjects" },
      { status: 502 },
    );
  }
}
