import axios from "axios";
import { NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

export async function GET() {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured", studyFields: [] },
      { status: 500 },
    );
  }

  try {
    const response = await axios.get(
      `${upstreamBaseUrl}/exam-panel/study-fields`,
      {
        timeout: 15000,
      },
    );

    return NextResponse.json(response.data, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Failed to fetch study fields", studyFields: [] },
      { status: 502 },
    );
  }
}
