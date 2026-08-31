const PANEL_HOME_URL =
  process.env.NEXT_PUBLIC_PANEL_HOME_URL || "http://localhost:5050/panel";

const PANEL_LOGIN_URL =
  process.env.NEXT_PUBLIC_PANEL_LOGIN_URL || "http://localhost:5050/panel/login";

const PANEL_EXAMS_URL =
  process.env.NEXT_PUBLIC_PANEL_URL || "http://localhost:5050/panel/exams";

export function getPanelHomeUrl() {
  return PANEL_HOME_URL.replace(/\/$/, "");
}

/** ریدایرکت به پنل اصلی همراه با پیام «عدم دسترسی به پنل آزمون» */
export function getPanelHomeUrlExamAccessDenied() {
  return `${getPanelHomeUrl()}?error=exam_panel_denied`;
}

export function getPanelLoginUrl() {
  return PANEL_LOGIN_URL;
}

export function getPanelExamsUrl() {
  return PANEL_EXAMS_URL;
}

/** لینک ورود با بازگشت به همین صفحهٔ آزمون */
export function buildExamLoginUrl(returnUrl?: string) {
  const target =
    returnUrl ||
    (typeof window !== "undefined" ? window.location.href : "");
  if (!target) return PANEL_LOGIN_URL;
  return `${PANEL_LOGIN_URL}?r=${encodeURIComponent(target)}`;
}

/** لینک تکمیل پروفایل با بازگشت به همین صفحهٔ آزمون */
export function buildExamCompleteProfileUrl(returnUrl?: string) {
  const target =
    returnUrl ||
    (typeof window !== "undefined" ? window.location.href : "");
  const base = getPanelHomeUrl();
  if (!target) return `${base}?needProfile=1`;
  return `${base}?needProfile=1&returnTo=${encodeURIComponent(target)}`;
}
