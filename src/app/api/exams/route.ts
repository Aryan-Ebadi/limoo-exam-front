import axios from "axios";
import { NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

export async function GET(request: Request) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured", exams: [] },
      { status: 500 },
    );
  }

  try {
    const cookie = request.headers.get("cookie") || "";
    const response = await axios.get(`${upstreamBaseUrl}/exam-panel/exams`, {
      timeout: 15000,
      headers: cookie ? { cookie } : undefined,
      validateStatus: () => true,
    });

    return NextResponse.json(response.data ?? { exams: [] }, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: "Failed to fetch exams", exams: [] },
      { status: 502 },
    );
  }
}
