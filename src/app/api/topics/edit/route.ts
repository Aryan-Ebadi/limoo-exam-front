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
    const uuid = readString(body?.uuid);
    const name = readString(body?.name);
    const description = readString(body?.description);
    const chapterUUID = readString(body?.chapterUUID);
    const stepUUID = readString(body?.stepUUID);
    const lessonUUID = readString(body?.lessonUUID);
    const studyFieldUUID = readString(body?.studyFieldUUID);

    if (!uuid) {
      return NextResponse.json({ message: "شناسه مبحث الزامی است" }, { status: 400 });
    }
    if (!name) {
      return NextResponse.json({ message: "نام مبحث الزامی است" }, { status: 400 });
    }
    if (!chapterUUID) {
      return NextResponse.json({ message: "فصل الزامی است" }, { status: 400 });
    }
    if (!stepUUID) {
      return NextResponse.json(
        { message: "پایه تحصیلی الزامی است" },
        { status: 400 },
      );
    }
    if (!studyFieldUUID) {
      return NextResponse.json(
        { message: "رشته تحصیلی الزامی است" },
        { status: 400 },
      );
    }
    if (!lessonUUID) {
      return NextResponse.json({ message: "درس الزامی است" }, { status: 400 });
    }

    const response = await axios.put(
      `${upstreamBaseUrl}/exam-panel/edit-topic`,
      {
        uuid,
        name,
        description,
        chapterUUID,
        stepUUID,
        lessonUUID,
        studyFieldUUID,
      },
      { timeout: 15000, headers: cookie ? { cookie } : undefined },
    );

    return NextResponse.json(response.data, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Failed to update topic" },
      { status: 502 },
    );
  }
}
