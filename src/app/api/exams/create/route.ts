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
    const name = readString(body?.name);
    const stepUUID = readString(body?.stepUUID);
    const studyFieldUUID = readString(body?.studyFieldUUID);
    const shamsiStartDate = readString(body?.shamsiStartDate);
    const startTime = readString(body?.startTime);
    const shamsiEndDate = readString(body?.shamsiEndDate);
    const endTime = readString(body?.endTime);
    const description = readString(body?.description);
    const duration = Number(body?.duration);
    const examPlanUUID = readString(body?.examPlanUUID);
    const status = readString(body?.status) || "در انتظار برگزاری";
    const academicYear = readString(body?.academicYear);
    const contributors = body?.contributors ?? {};
    const designers = readString(contributors.designers);
    const editors = readString(contributors.editors);
    const autoStart = body?.autoStart ?? {};
    const autoStartEnabled = Boolean(autoStart.enabled);
    const shamsiResultPublishDate = readString(body?.shamsiResultPublishDate);
    const resultPublishTime = readString(body?.resultPublishTime);

    if (!name) {
      return NextResponse.json({ message: "نام آزمون الزامی است" }, { status: 400 });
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
    if (!shamsiStartDate) {
      return NextResponse.json(
        { message: "تاریخ شروع آزمون الزامی است" },
        { status: 400 },
      );
    }
    if (!startTime) {
      return NextResponse.json(
        { message: "زمان شروع آزمون الزامی است" },
        { status: 400 },
      );
    }
    if (!shamsiEndDate) {
      return NextResponse.json(
        { message: "تاریخ پایان آزمون الزامی است" },
        { status: 400 },
      );
    }
    if (!endTime) {
      return NextResponse.json(
        { message: "زمان پایان آزمون الزامی است" },
        { status: 400 },
      );
    }
    if (!Number.isFinite(duration) || duration <= 0) {
      return NextResponse.json(
        { message: "مدت زمان آزمون الزامی است" },
        { status: 400 },
      );
    }

    if (!academicYear) {
      return NextResponse.json(
        { message: "سال تحصیلی الزامی است" },
        { status: 400 },
      );
    }

    const response = await axios.post(
      `${upstreamBaseUrl}/exam-panel/create-exam`,
      {
        name,
        stepUUID,
        studyFieldUUID,
        academicYear,
        shamsiStartDate,
        startTime,
        shamsiEndDate,
        endTime,
        duration,
        ...(examPlanUUID ? { examPlanUUID } : {}),
        ...(description ? { description } : {}),
        ...(shamsiResultPublishDate !== "" || resultPublishTime !== ""
          ? {
              shamsiResultPublishDate:
                shamsiResultPublishDate !== "" ? shamsiResultPublishDate : null,
              resultPublishTime:
                resultPublishTime !== "" ? resultPublishTime : null,
            }
          : {}),
        status,
        contributors: {
          designers,
          editors,
        },
        autoStart: {
          enabled: autoStartEnabled,
          shamsiStartDate: readString(autoStart.shamsiStartDate) || shamsiStartDate,
          startTime: readString(autoStart.startTime) || startTime,
        },
      },
      { timeout: 15000, headers: cookie ? { cookie } : undefined },
    );

    return NextResponse.json(response.data, { status: 200 });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return NextResponse.json(
        error.response.data ?? { message: "Upstream error" },
        { status: error.response.status },
      );
    }

    return NextResponse.json(
      { message: "Failed to create exam" },
      { status: 502 },
    );
  }
}
