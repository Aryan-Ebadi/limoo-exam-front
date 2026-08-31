/**
 * مسیرهای متمرکز اپلیکیشن آزمون.
 *
 * معماری:
 *   /                      → ریدایرکت به داشبورد پنل
 *   /examdashboard/**      → پنل مدیریت آزمون (ادمین)
 *   /exam/[examUUID]/**    → جریان دانش‌آموز (ورود / شرکت / نتیجه)
 *
 * برای لینک‌ها و router.push فقط از این ماژول استفاده کنید
 * تا جابه‌جایی مسیرها یک‌جا قابل‌کنترل باشد.
 */

const PANEL_BASE = "/examdashboard";
const EXAM_BASE = "/exam";

export const panelRoutes = {
  root: PANEL_BASE,
  exams: `${PANEL_BASE}/exams`,
  examsNew: `${PANEL_BASE}/exams/new`,
  examEdit: (examId: string | number) =>
    `${PANEL_BASE}/exams/${examId}/edit`,
  examQuestions: (examId: string | number) =>
    `${PANEL_BASE}/exams/${examId}/questions`,
  examQuestionCreate: (examId: string | number) =>
    `${PANEL_BASE}/exams/${examId}/questions/create`,
  examTech: (examId: string | number) =>
    `${PANEL_BASE}/exams/${examId}/tech`,
  examTechStudents: (examId: string | number, filter?: string) => {
    const base = `${PANEL_BASE}/exams/${examId}/tech/students`;
    return filter ? `${base}?filter=${encodeURIComponent(filter)}` : base;
  },
  strategicPlan: `${PANEL_BASE}/strategic-plan`,
  academicYears: `${PANEL_BASE}/academic-years`,
  chapter: `${PANEL_BASE}/chapter`,
  topic: `${PANEL_BASE}/topic`,
} as const;

export const studentExamRoutes = {
  entry: (examUUID: string) => `${EXAM_BASE}/${examUUID}`,
  take: (examUUID: string) => `${EXAM_BASE}/${examUUID}/take`,
  result: (examUUID: string) => `${EXAM_BASE}/${examUUID}/result`,
  reportCard: (examUUID: string) =>
    `${EXAM_BASE}/${examUUID}/result/report-card`,
  complete: (examUUID: string) => `${EXAM_BASE}/${examUUID}/complete`,
} as const;

/** مسیر خانهٔ اپ (داشبورد پنل) */
export const APP_HOME = panelRoutes.root;

export function isPanelPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return (
    pathname === PANEL_BASE || pathname.startsWith(`${PANEL_BASE}/`)
  );
}

export function isStudentExamPath(
  pathname: string | null | undefined,
): boolean {
  if (!pathname) return false;
  return pathname === EXAM_BASE || pathname.startsWith(`${EXAM_BASE}/`);
}
