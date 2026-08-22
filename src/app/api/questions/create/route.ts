import axios from "axios";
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
    const body = await request.json();
    const options = Array.isArray(body?.options) ? body.options : [];
    const answerCount = options.filter(
      (item: { isAnswer?: unknown }) => item?.isAnswer === true,
    ).length;
    const classifications = Array.isArray(body?.classifications)
      ? body.classifications
      : [];

    if (options.length !== 4) {
      return NextResponse.json(
        { message: "دقیقاً ۴ گزینه برای سوال الزامی است" },
        { status: 400 },
      );
    }
    if (answerCount !== 1) {
      return NextResponse.json(
        { message: "دقیقاً یکی از گزینه‌ها باید پاسخ صحیح باشد" },
        { status: 400 },
      );
    }
    if (classifications.length > 0) {
      const incomplete = classifications.some(
        (item: {
          studyFieldUUID?: unknown;
          lessonUUID?: unknown;
          chapterUUID?: unknown;
          topicUUID?: unknown;
        }) =>
          !item?.studyFieldUUID ||
          !item?.lessonUUID ||
          !item?.chapterUUID ||
          !item?.topicUUID,
      );
      if (incomplete) {
        return NextResponse.json(
          { message: "اطلاعات برچسب‌های آموزشی کامل نیست" },
          { status: 400 },
        );
      }
    }

    const cookie = request.headers.get("cookie") || "";
    const response = await axios.post(
      `${upstreamBaseUrl}/exam-panel/create-question`,
      body,
      {
        timeout: 15000,
        headers: cookie ? { cookie } : undefined,
      },
    );

    return NextResponse.json(response.data, { status: response.status });
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      return NextResponse.json(
        error.response.data ?? { message: "Upstream error" },
        { status: error.response.status },
      );
    }

    return NextResponse.json(
      { message: "Failed to create question" },
      { status: 502 },
    );
  }
}
