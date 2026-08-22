"use client";

import QuestionCard from "@/components/exam/QuestionCard";
import type { Question, QuestionStatus } from "@/store/slices/examSlice";

export function buildOverlapNotice(names: string[]) {
  const [a, b] = names;
  if (!a || !b) return "";
  return `توجه: درس‌های «${a}» و «${b}» با یکدیگر همپوشانی دارند. لطفاً فقط به یکی از آن‌ها پاسخ دهید. در صورت پاسخ به هر دو، درسی که نمرهٔ بالاتری کسب کنید در کارنامه لحاظ خواهد شد.`;
}

export function buildOverlapAnswerToast(otherLessonName: string) {
  return `توجه: این درس با «${otherLessonName}» همپوشانی دارد. پیشنهاد می‌کنیم فقط به یکی از این دو درس پاسخ دهید.`;
}

export default function OverlapSubjectSection({
  names,
  boxes,
  answers,
  questionStatuses,
  onAnswer,
  onStatusChange,
}: {
  names: string[];
  boxes: Array<{
    uuid: string;
    name: string;
    questions: Question[];
  }>;
  answers: Record<number, string>;
  questionStatuses: Record<number, QuestionStatus>;
  onAnswer: (question: Question, val: string | null) => void;
  onStatusChange: (questionId: number, status: QuestionStatus) => void;
}) {
  const notice = buildOverlapNotice(names);

  return (
    <section className="space-y-4">
      {notice ? (
        <div
          className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-7 text-amber-950"
          role="note"
        >
          {notice}
        </div>
      ) : null}

      <div className="space-y-6">
        {boxes.map((box) => (
          <div
            key={box.uuid}
            className="rounded-2xl border border-slate-300/80 bg-slate-50/80 p-4 shadow-sm sm:p-5"
          >
            <div className="mb-5 border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-800">{box.name}</h3>
              <p className="mt-1 text-[11px] text-slate-500">
                سوالات این بخش را جدا از بخش همپوشان پاسخ دهید
              </p>
            </div>

            {box.questions.length > 0 ? (
              <div className="space-y-1">
                {box.questions.map((q) => (
                  <div key={q.uuid || q.id} id={`question-${q.id}`}>
                    <QuestionCard
                      question={q}
                      answer={answers[q.id] || null}
                      status={questionStatuses[q.id] || null}
                      onAnswer={(val) => onAnswer(q, val)}
                      onStatusChange={(status) => onStatusChange(q.id, status)}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-slate-400">
                سوالی برای این زیرعنوان وجود ندارد
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
