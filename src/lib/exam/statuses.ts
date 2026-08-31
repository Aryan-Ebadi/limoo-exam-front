/** وضعیت‌هایی که در فرم و بک‌اند ذخیره می‌شوند */
export const EXAM_STATUSES = [
  "پیش نویس",
  "در انتظار برگزاری",
  "در حال برگزاری",
  "برگزار شده",
] as const;

export type ExamStoredStatus = (typeof EXAM_STATUSES)[number];
