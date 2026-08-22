import axios from "axios";
import { NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

type RouteContext = {
  params: Promise<{ uuid: string; attemptUUID: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured" },
      { status: 500 },
    );
  }

  try {
    const { uuid, attemptUUID } = await context.params;
    const cookie = request.headers.get("cookie") || "";
    const body = await request.json();

    const response = await axios.patch(
      `${upstreamBaseUrl}/exam-panel/exams/${uuid}/attempts/${attemptUUID}/extend-deadline`,
      body,
      {
        timeout: 10000,
        headers: {
          "Content-Type": "application/json",
          ...(cookie ? { cookie } : {}),
        },
        validateStatus: () => true,
      },
    );

    return NextResponse.json(response.data ?? {}, {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return NextResponse.json(error.response.data ?? { message: "Upstream error" }, {
        status: error.response.status,
        headers: { "Cache-Control": "no-store" },
      });
    }
    return NextResponse.json(
      { message: "تغییر مهلت ناموفق بود." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
