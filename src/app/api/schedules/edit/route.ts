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
    const title = readString(body?.title);
    const duration =
      body?.duration === undefined || body?.duration === null
        ? undefined
        : Number(body.duration);
    const order =
      body?.order === undefined || body?.order === null
        ? undefined
        : Number(body.order);

    if (!examUUID || !scheduleUUID) {
      return NextResponse.json(
        { message: "شناسه آزمون و دفترچه الزامی است" },
        { status: 400 },
      );
    }

    const response = await axios.put(
      `${upstreamBaseUrl}/exam-panel/edit-schedule`,
      {
        examUUID,
        scheduleUUID,
        title: title || undefined,
        duration: Number.isFinite(duration) ? duration : undefined,
        order: Number.isFinite(order) ? order : undefined,
      },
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
      { message: "Failed to update schedule" },
      { status: 502 },
    );
  }
}
