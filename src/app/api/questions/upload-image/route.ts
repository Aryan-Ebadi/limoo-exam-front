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
    const formData = await request.formData();
    const cookie = request.headers.get("cookie") || "";

    const response = await fetch(
      `${upstreamBaseUrl}/exam-panel/upload-question-image`,
      {
        method: "POST",
        headers: cookie ? { cookie } : undefined,
        body: formData,
      },
    );

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: "Failed to upload question image" },
      { status: 502 },
    );
  }
}
