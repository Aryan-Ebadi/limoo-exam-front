import axios from "axios";
import { NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

export async function GET(request: Request) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured", steps: [] },
      { status: 500 },
    );
  }

  try {
    const cookie = request.headers.get("cookie") || "";
    const response = await axios.get(`${upstreamBaseUrl}/exam-panel/steps`, { timeout: 15000, headers: cookie ? { cookie } : undefined });

    return NextResponse.json(response.data, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Failed to fetch steps", steps: [] },
      { status: 502 },
    );
  }
}
