import type { ExamResultSubjectStats } from "@/lib/api/examResult";

type Props = {
  subject: ExamResultSubjectStats;
  index: number;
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

export default function ReportCardSubjectRow({ subject, index }: Props) {
  const total = Math.max(subject.totalQuestions, 1);
  const correctPct = (subject.correctCount / total) * 100;
  const wrongPct = (subject.wrongCount / total) * 100;
  const unansweredPct = (subject.unansweredCount / total) * 100;
  const percentNegative = subject.percent < 0;

  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-sm font-bold text-slate-600">
            {fa(index + 1)}
          </span>
          <div>
            <h3 className="text-base font-bold text-slate-900 sm:text-lg">
              {subject.name}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {fa(subject.totalQuestions)} سوال
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge label="درصد خام" value={formatPercent(subject.rawPercent)} />
          <Badge
            label="درصد"
            value={formatPercent(subject.percent)}
            danger={percentNegative}
            highlight
          />
        </div>
      </div>

      <div
        className="mt-4 flex h-3 overflow-hidden rounded-full bg-slate-100"
        title={`درست ${fa(subject.correctCount)} · نادرست ${fa(subject.wrongCount)} · نزده ${fa(subject.unansweredCount)}`}
      >
        {correctPct > 0 && (
          <div
            className="h-full bg-emerald-500 transition-all"
            style={{ width: `${correctPct}%` }}
          />
        )}
        {wrongPct > 0 && (
          <div
            className="h-full bg-red-400 transition-all"
            style={{ width: `${wrongPct}%` }}
          />
        )}
        {unansweredPct > 0 && (
          <div
            className="h-full bg-slate-300 transition-all"
            style={{ width: `${unansweredPct}%` }}
          />
        )}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-3">
        <Metric label="درست" value={fa(subject.correctCount)} tone="green" />
        <Metric label="نادرست" value={fa(subject.wrongCount)} tone="red" />
        <Metric label="نزده" value={fa(subject.unansweredCount)} tone="gray" />
      </div>
    </article>
  );
}

function Badge({
  label,
  value,
  danger,
  highlight,
}: {
  label: string;
  value: string;
  danger?: boolean;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl px-3 py-2 text-center ${
        danger
          ? "bg-red-50 text-red-600"
          : highlight
            ? "bg-primary/10 text-primary"
            : "bg-sky-50 text-sky-700"
      }`}
    >
      <p className="text-[10px] font-semibold opacity-80">{label}</p>
      <p className="text-sm font-bold tabular-nums">{value}</p>
    </div>
  );
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "green" | "red" | "gray";
}) {
  const tones = {
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-red-50 text-red-600",
    gray: "bg-slate-100 text-slate-600",
  };

  return (
    <div className={`rounded-2xl px-3 py-2.5 text-center ${tones[tone]}`}>
      <p className="text-[11px] font-semibold opacity-80">{label}</p>
      <p className="mt-0.5 text-base font-bold tabular-nums">{value}</p>
    </div>
  );
}
