import axios from "axios";
import { NextRequest, NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

export async function GET(request: NextRequest) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured" },
      { status: 500 },
    );
  }

  const uuid = request.nextUrl.searchParams.get("uuid")?.trim();
  if (!uuid) {
    return NextResponse.json(
      { message: "شناسه آزمون الزامی است" },
      { status: 400 },
    );
  }

  try {
    const response = await axios.get(`${upstreamBaseUrl}/exam-panel/exam`, {
      params: { uuid },
      timeout: 15000,
    });

    return NextResponse.json(response.data, { status: 200 });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return NextResponse.json(
        error.response.data ?? { message: "Upstream error" },
        { status: error.response.status },
      );
    }

    return NextResponse.json(
      { message: "Failed to fetch exam" },
      { status: 502 },
    );
  }
}
