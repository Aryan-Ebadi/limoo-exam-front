import axios from "axios";
import { NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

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
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const isActive =
      body?.isActive === undefined ? undefined : Boolean(body.isActive);
    const sortOrder =
      body?.sortOrder === undefined || body?.sortOrder === null
        ? undefined
        : Number(body.sortOrder);

    if (!name) {
      return NextResponse.json(
        { message: "نام سال تحصیلی الزامی است" },
        { status: 400 },
      );
    }

    const response = await axios.post(
      `${upstreamBaseUrl}/exam-panel/create-academic-year`,
      {
        name,
        ...(isActive !== undefined ? { isActive } : {}),
        ...(sortOrder !== undefined && Number.isFinite(sortOrder)
          ? { sortOrder }
          : {}),
      },
      { timeout: 15000, headers: cookie ? { cookie } : undefined },
    );

    return NextResponse.json(response.data, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Failed to create academic year" },
      { status: 502 },
    );
  }
}
