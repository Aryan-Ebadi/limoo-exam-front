import type { ExamResultOverall, ExamResultStudent } from "@/lib/api/examResult";

type Props = {
  examName: string;
  student?: ExamResultStudent;
  overall: ExamResultOverall;
  scheduleLabel?: string | null;
};

function fa(n: number) {
  return n.toLocaleString("fa-IR");
}

function formatPercent(value: number) {
  const rounded = Math.round(value * 100) / 100;
  return `${rounded.toLocaleString("fa-IR", {
    maximumFractionDigits: 2,
  })}٪`;
}

export default function ReportCardSummary({
  examName,
  student,
  overall,
  scheduleLabel,
}: Props) {
  const percentNegative = overall.percent < 0;

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="bg-gradient-to-l from-primary/90 via-primary to-secondary px-6 py-6 text-white sm:px-8">
        <p className="text-sm font-medium text-white/85">کارنامه آزمون</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{examName}</h1>
        {student?.fullName && (
          <p className="mt-2 text-sm font-medium text-white/90">
            {student.fullName}
          </p>
        )}
        {scheduleLabel && (
          <p className="mt-1 text-xs text-white/75">{scheduleLabel}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3 lg:grid-cols-6 sm:p-6">
        <Stat
          label="تعداد سوال"
          value={fa(overall.totalQuestions)}
          tone="slate"
        />
        <Stat
          label="درست"
          value={fa(overall.correctCount)}
          tone="green"
        />
        <Stat
          label="نادرست"
          value={fa(overall.wrongCount)}
          tone="red"
        />
        <Stat
          label="نزده"
          value={fa(overall.unansweredCount)}
          tone="gray"
        />
        <Stat
          label="درصد خام"
          value={formatPercent(overall.rawPercent)}
          tone="blue"
        />
        <Stat
          label="درصد"
          value={formatPercent(overall.percent)}
          tone={percentNegative ? "red" : "primary"}
        />
      </div>
    </section>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "slate" | "green" | "red" | "gray" | "blue" | "primary";
}) {
  const tones: Record<typeof tone, string> = {
    slate: "bg-slate-50 text-slate-800",
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-red-50 text-red-600",
    gray: "bg-slate-100 text-slate-600",
    blue: "bg-sky-50 text-sky-700",
    primary: "bg-primary/10 text-primary",
  };

  return (
    <div className={`rounded-2xl px-3 py-3 text-center ${tones[tone]}`}>
      <p className="text-[11px] font-semibold opacity-80">{label}</p>
      <p className="mt-1 text-lg font-bold tabular-nums sm:text-xl">{value}</p>
    </div>
  );
}
