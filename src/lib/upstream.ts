/**
 * هدر Cookie درخواست مرورگر را برای پروکسی به بک‌اند آماده می‌کند.
 * بدون این، با EXAM_PANEL_REQUIRE_AUTH=true همهٔ /exam-panel با ۴۰۳ برمی‌گردند.
 */
export function upstreamCookieHeaders(
  request: Request,
): Record<string, string> | undefined {
  const cookie = request.headers.get("cookie") || "";
  return cookie ? { cookie } : undefined;
}

export function getUpstreamBaseUrl(): string {
  return (process.env.API_BASE_URL || "").replace(/\/$/, "");
}
