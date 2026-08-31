import axios from "axios";
import { NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

export async function GET(request: Request) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured", academicYears: [] },
      { status: 500 },
    );
  }

  try {
    const cookie = request.headers.get("cookie") || "";
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get("includeInactive");
    const query =
      includeInactive === "true" ? "?includeInactive=true" : "";

    const response = await axios.get(
      `${upstreamBaseUrl}/exam-panel/academic-years${query}`,
      {
        timeout: 15000,
        headers: cookie ? { cookie } : undefined,
        validateStatus: () => true,
      },
    );

    return NextResponse.json(response.data ?? { academicYears: [] }, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: "Failed to fetch academic years", academicYears: [] },
      { status: 502 },
    );
  }
}
