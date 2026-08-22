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
    const body = await request.json();
    const cookie = request.headers.get("cookie") || "";
    const response = await axios.delete(`${upstreamBaseUrl}/exam-panel/delete-question`, {
      data: body,
      timeout: 15000,
      headers: cookie ? { cookie } : undefined,
    });
    return NextResponse.json(response.data, { status: response.status });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return NextResponse.json(
        error.response.data ?? { message: "Upstream error" },
        { status: error.response.status },
      );
    }
    return NextResponse.json(
      { message: "Failed to delete question" },
      { status: 502 },
    );
  }
}
