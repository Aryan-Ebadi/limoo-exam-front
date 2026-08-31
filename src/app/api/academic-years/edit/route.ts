import axios from "axios";
import { NextResponse } from "next/server";

const upstreamBaseUrl = process.env.API_BASE_URL;

function upstreamErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string } | undefined;
    if (typeof data?.message === "string" && data.message.trim()) {
      return data.message;
    }
  }
  return fallback;
}

export async function PUT(request: Request) {
  if (!upstreamBaseUrl) {
    return NextResponse.json(
      { message: "API_BASE_URL is not configured" },
      { status: 500 },
    );
  }

  try {
    const cookie = request.headers.get("cookie") || "";
    const body = await request.json();
    const uuid = typeof body?.uuid === "string" ? body.uuid.trim() : "";
    const name =
      typeof body?.name === "string" ? body.name.trim() : undefined;
    const isActive =
      body?.isActive === undefined ? undefined : Boolean(body.isActive);
    const sortOrder =
      body?.sortOrder === undefined || body?.sortOrder === null
        ? undefined
        : Number(body.sortOrder);

    if (!uuid) {
      return NextResponse.json(
        { message: "شناسه سال تحصیلی الزامی است" },
        { status: 400 },
      );
    }

    const response = await axios.put(
      `${upstreamBaseUrl}/exam-panel/edit-academic-year`,
      {
        uuid,
        ...(name !== undefined ? { name } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
        ...(sortOrder !== undefined && Number.isFinite(sortOrder)
          ? { sortOrder }
          : {}),
      },
      {
        timeout: 15000,
        headers: {
          "Content-Type": "application/json",
          ...(cookie ? { cookie } : {}),
        },
        validateStatus: () => true,
      },
    );

    return NextResponse.json(response.data ?? {}, {
      status: response.status,
    });
  } catch (error) {
    return NextResponse.json(
      {
        message: upstreamErrorMessage(
          error,
          "خطا در ویرایش سال تحصیلی",
        ),
      },
      { status: 502 },
    );
  }
}
