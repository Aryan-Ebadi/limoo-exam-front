import axios from "axios";
import { NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

export async function GET(request: Request) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured", examPlans: [] },
      { status: 500 },
    );
  }

  try {
    const cookie = request.headers.get("cookie") || "";
    const { searchParams } = new URL(request.url);
    const academicYear = searchParams.get("academicYear");
    const query = academicYear
      ? `?academicYear=${encodeURIComponent(academicYear)}`
      : "";

    const response = await axios.get(
      `${upstreamBaseUrl}/exam-panel/exam-plans${query}`,
      {
        timeout: 15000,
        headers: cookie ? { cookie } : undefined,
        validateStatus: () => true,
      },
    );

    return NextResponse.json(response.data ?? { examPlans: [] }, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: "Failed to fetch exam plans", examPlans: [] },
      { status: 502 },
    );
  }
}
