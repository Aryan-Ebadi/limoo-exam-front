import axios from "axios";
import { NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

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
    const uuid = typeof body?.uuid === "string" ? body.uuid.trim() : "";
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const academicYear =
      typeof body?.academicYear === "string" ? body.academicYear.trim() : "";
    const description =
      typeof body?.description === "string" ? body.description.trim() : "";

    if (!uuid || !name) {
      return NextResponse.json(
        { message: "شناسه و نام برنامه الزامی است" },
        { status: 400 },
      );
    }

    if (!academicYear) {
      return NextResponse.json(
        { message: "سال تحصیلی الزامی است" },
        { status: 400 },
      );
    }

    const response = await axios.put(
      `${upstreamBaseUrl}/exam-panel/edit-exam-plan`,
      { uuid, name, academicYear, description },
      { timeout: 15000, headers: cookie ? { cookie } : undefined },
    );

    return NextResponse.json(response.data, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Failed to update exam plan" },
      { status: 502 },
    );
  }
}
