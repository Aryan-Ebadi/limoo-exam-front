import axios from "axios";
import { NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

export async function DELETE(request: Request) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured" },
      { status: 500 },
    );
  }

  try {
    const cookie = request.headers.get("cookie") || "";
    const body = await request.json();
    const uuid = typeof body?.uuid === "string" ? body.uuid.trim() : "";

    if (!uuid) {
      return NextResponse.json(
        { message: "شناسه سال تحصیلی الزامی است" },
        { status: 400 },
      );
    }

    const response = await axios.delete(
      `${upstreamBaseUrl}/exam-panel/delete-academic-year`,
      {
        timeout: 15000,
        headers: cookie ? { cookie } : undefined,
        data: { uuid },
      },
    );

    return NextResponse.json(response.data, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Failed to delete academic year" },
      { status: 502 },
    );
  }
}
